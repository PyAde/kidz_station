(() => {
 const stores={denpasar:{name:'Kidz Station Denpasar',area:'Denpasar, Bali',point:[115.2167,-8.6705],query:'Kidz Station Denpasar Bali'},kuta:{name:'Kidz Station Kuta',area:'Kuta, Kabupaten Badung, Bali',point:[115.172,-8.722],query:'Kidz Station Kuta Bali'}};
 const status=document.querySelector('#map-status'),buttons=[...document.querySelectorAll('[data-store]')],modes=[document.querySelector('#terrain-on'),document.querySelector('#terrain-off')];
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;let map,ready=false,current='denpasar',terrain=true,markers=[],timer;
 const bounds=[[114.43,-8.88],[115.74,-8.00]];
 const mapsURL=s=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(s.query);
 function select(id,fly=true){const s=stores[id];if(!s)return;current=id;document.querySelector('#store-title').textContent=s.name;const a=document.querySelector('#store-address');a.textContent=s.area+' ↗';a.href=mapsURL(s);document.querySelector('#maps-link').href=mapsURL(s);buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.store===id)));markers.forEach(m=>m.element.setAttribute('aria-pressed',String(m.id===id)));if(ready&&fly)map.flyTo({center:s.point,zoom:13.8,pitch:terrain?48:0,bearing:terrain?-12:0,duration:reduced?0:1600,essential:false});}
 buttons.forEach(b=>b.addEventListener('click',()=>select(b.dataset.store)));
 function error(message){status.textContent=message;status.hidden=false;}
 function mode(value){terrain=value;modes.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===0?value:!value)));if(!ready)return;map.setTerrain(value?{source:'bali-terrain',exaggeration:1.35}:null);map.easeTo({pitch:value?48:0,bearing:value?-12:0,duration:reduced?0:700});}
 function overview(){if(!ready)return;map.fitBounds(bounds,{padding:innerWidth<560?25:38,pitch:terrain?46:0,bearing:terrain?-12:0,duration:reduced?0:1200});}
 modes[0].addEventListener('click',()=>mode(true));modes[1].addEventListener('click',()=>mode(false));document.querySelector('#all-bali').addEventListener('click',overview);
 function start(){
  if(map)return;
  if(typeof maplibregl==='undefined'){error('Peta belum dapat dimuat. Pilih area di daftar untuk membuka Google Maps.');return;}
  try{map=new maplibregl.Map({container:'bali-map',style:'https://tiles.openfreemap.org/styles/liberty',bounds,fitBoundsOptions:{padding:35},pitch:46,bearing:-12,maxPitch:65,maxZoom:18,minZoom:6,maxBounds:[[113.8,-9.5],[116.5,-7.5]],attributionControl:true,cooperativeGestures:true,fadeDuration:reduced?0:250});
   map.addControl(new maplibregl.NavigationControl({visualizePitch:true}),'top-right');map.addControl(new maplibregl.ScaleControl({maxWidth:100,unit:'metric'}),'bottom-left');
   timer=setTimeout(()=>error('Peta masih memuat. Sambil menunggu, pilih area dan buka Google Maps.'),20000);
   map.on('load',()=>{
    map.addSource('bali-terrain',{type:'raster-dem',url:'https://tiles.mapterhorn.com/tilejson.json',encoding:'terrarium',tileSize:512});
    if(terrain)map.setTerrain({source:'bali-terrain',exaggeration:1.35});
    // Labels are region-name anchors, not store coordinates or administrative boundaries.
    const regions=[['JEMBRANA',114.67,-8.30],['TABANAN',115.06,-8.41],['BULELENG',114.98,-8.16],['BADUNG',115.19,-8.50],['GIANYAR',115.30,-8.48],['BANGLI',115.36,-8.30],['KLUNGKUNG',115.43,-8.55],['KARANGASEM',115.57,-8.37]];
    map.addSource('bali-regions',{type:'geojson',data:{type:'FeatureCollection',features:regions.map(([name,x,y])=>({type:'Feature',properties:{name:'KAB. '+name},geometry:{type:'Point',coordinates:[x,y]}}))}});
    map.addLayer({id:'bali-regions-label',type:'symbol',source:'bali-regions',minzoom:7,maxzoom:11,layout:{'text-field':['get','name'],'text-font':['Noto Sans Regular'],'text-size':['interpolate',['linear'],['zoom'],7,10,10,12],'text-letter-spacing':.07,'text-allow-overlap':false},paint:{'text-color':'#385574','text-halo-color':'#ffffff','text-halo-width':1.6}});
    Object.entries(stores).forEach(([id,s])=>{const el=document.createElement('button');el.type='button';el.className='map-marker';el.setAttribute('aria-label','Lihat detail area contoh '+s.area);el.setAttribute('aria-pressed',String(id===current));const img=document.createElement('img');img.src='./vendor/map-pin.svg';img.alt='';el.append(img,document.createTextNode(id==='denpasar'?'Denpasar':'Kuta'));el.addEventListener('click',()=>select(id));new maplibregl.Marker({element:el,anchor:'bottom'}).setLngLat(s.point).addTo(map);markers.push({id,element:el});});
    ready=true;clearTimeout(timer);status.hidden=true;map.resize();overview();
   });
   map.on('error',e=>{console.warn('Map data unavailable:',e.error?.message||'Unknown map error');error('Sebagian data peta belum termuat. Detail area dan tautan Google Maps tetap dapat digunakan.');});
   map.on('idle',()=>{if(ready&&map.areTilesLoaded())status.hidden=true;});
   new ResizeObserver(()=>map.resize()).observe(document.querySelector('#bali-map'));
  }catch(e){console.warn('Map unavailable:',e.message);error('Peta interaktif belum tersedia di perangkat ini. Pilih area dan buka Google Maps.');}
 }
 select('denpasar',false);
 if('IntersectionObserver'in window){const io=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){start();io.disconnect();}},{rootMargin:'300px'});io.observe(document.querySelector('#lokasi'));}else start();
})();
