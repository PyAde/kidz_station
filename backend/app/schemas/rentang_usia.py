from pydantic import BaseModel, ConfigDict


class RentangUsiaOut(BaseModel):
  

    model_config = ConfigDict(from_attributes=True)

    id_rentang_usia: int
    usia_awal: int
    usia_akhir: int | None
