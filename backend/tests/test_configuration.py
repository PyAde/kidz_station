import asyncio
import os
import unittest
from unittest.mock import patch

from app.core.database import Settings, get_engine, get_settings
from app.main import app


class ConfigurationTests(unittest.TestCase):
    def tearDown(self):
        get_engine.cache_clear()
        get_settings.cache_clear()

    def test_remote_connection_requires_ca(self):
        settings = Settings(database_url='mysql+pymysql://u:p@db.example:1234/db?charset=utf8mb4', aiven_ca_cert='')
        with patch('app.core.database.get_settings', return_value=settings):
            with self.assertRaisesRegex(ValueError, 'AIVEN_CA_CERT'):
                get_engine()

    def test_local_connection_pool_configuration(self):
        settings = Settings(database_url='mysql+pymysql://u:p@localhost/db?charset=utf8mb4', database_tls=False)
        with patch('app.core.database.get_settings', return_value=settings), patch('app.core.database.create_engine') as create:
            get_engine()
            self.assertEqual(create.call_args.kwargs['pool_size'], 2)
            self.assertEqual(create.call_args.kwargs['max_overflow'], 0)
            self.assertNotIn('ssl', create.call_args.kwargs['connect_args'])

    def test_url_cannot_override_tls(self):
        settings = Settings(database_url='mysql+pymysql://u:p@db.example/db?charset=utf8mb4&ssl_check_hostname=false')
        with patch('app.core.database.get_settings', return_value=settings):
            with self.assertRaisesRegex(ValueError, 'TLS'):
                get_engine()

    def test_cors_preflight_allowed_and_denied(self):
        async def request(origin):
            messages = []
            async def receive():
                return {'type': 'http.request', 'body': b'', 'more_body': False}
            async def send(message):
                messages.append(message)
            scope = {'type': 'http', 'asgi': {'version': '3.0'}, 'http_version': '1.1', 'method': 'OPTIONS',
                     'scheme': 'http', 'path': '/api/health', 'raw_path': b'/api/health', 'query_string': b'',
                     'headers': [(b'origin', origin.encode()), (b'access-control-request-method', b'GET')],
                     'server': ('test', 80), 'client': ('test', 1234)}
            await app(scope, receive, send)
            return messages[0]
        allowed = asyncio.run(request('http://localhost:5173'))
        denied = asyncio.run(request('https://untrusted.example'))
        self.assertEqual(allowed['status'], 200)
        self.assertEqual(dict(allowed['headers'])[b'access-control-allow-origin'], b'http://localhost:5173')
        self.assertEqual(denied['status'], 400)
        self.assertNotIn(b'access-control-allow-origin', dict(denied['headers']))


if __name__ == '__main__':
    unittest.main()
