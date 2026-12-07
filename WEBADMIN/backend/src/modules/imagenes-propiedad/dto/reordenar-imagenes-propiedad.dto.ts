import { ArrayMinSize, IsArray, IsUUID } from 'class-validator';

export class ReordenarImagenesPropiedadDto {
  @IsArray()
  @ArrayMinSize(1)
  @IsUUID('4', { each: true })
  ids_imagenes: string[];
}
