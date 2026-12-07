import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { Publico } from '../../common/decorators/publico.decorator';
import { RolesPermitidos } from '../../common/decorators/roles.decorator';
import { UsuarioActual } from '../../common/decorators/usuario-actual.decorator';
import { ROLES_WEBADMIN } from '../../common/constants/roles.constant';
import type { UsuarioJwt } from '../../common/interfaces/usuario-jwt.interface';
import type { ArchivoSubido } from '../../common/utils/archivos.util';
import { AuthService } from './auth.service';
import { CambiarContraseniaDto } from './dto/cambiar-contrasenia.dto';
import { IniciarSesionDto } from './dto/iniciar-sesion.dto';
import { RefrescarSesionMovilDto } from './dto/refrescar-sesion-movil.dto';
import { RestablecerContraseniaDto } from './dto/restablecer-contrasenia.dto';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  @Publico()
  @Post('iniciar-sesion')
  iniciarSesion(
    @Body() iniciarSesionDto: IniciarSesionDto,
    @Res({ passthrough: true }) respuesta: Response,
  ) {
    return this.authService.iniciarSesion(iniciarSesionDto, respuesta);
  }

  @Publico()
  @Post('movil/iniciar-sesion')
  iniciarSesionMovil(@Body() iniciarSesionDto: IniciarSesionDto) {
    return this.authService.iniciarSesionMovil(iniciarSesionDto);
  }

  @Publico()
  @Post('refrescar')
  refrescarSesion(
    @Req() solicitud: Request,
    @Res({ passthrough: true }) respuesta: Response,
  ) {
    const nombreCookie = this.configService.get<string>(
      'entorno.cookies.refreshToken',
    );
    const tokenRefresco = nombreCookie
      ? solicitud.cookies?.[nombreCookie]
      : undefined;

    return this.authService.refrescarSesionWeb(respuesta, tokenRefresco);
  }

  @Publico()
  @Post('movil/refrescar')
  refrescarSesionMovil(
    @Body() refrescarSesionMovilDto: RefrescarSesionMovilDto,
  ) {
    return this.authService.refrescarSesionMovil(refrescarSesionMovilDto);
  }

  @Post('cerrar-sesion')
  cerrarSesion(@Res({ passthrough: true }) respuesta: Response) {
    return this.authService.cerrarSesion(respuesta);
  }

  @Get('perfil')
  obtenerPerfil(@UsuarioActual() usuario: UsuarioJwt) {
    return this.authService.obtenerPerfil(usuario);
  }

  @Get('movil/perfil')
  obtenerPerfilMovil(@UsuarioActual() usuario: UsuarioJwt) {
    return this.authService.obtenerPerfilMovil(usuario);
  }

  @Patch('movil/perfil/foto')
  @UseInterceptors(FileInterceptor('archivo'))
  actualizarFotoPerfilMovil(
    @UsuarioActual() usuario: UsuarioJwt,
    @UploadedFile() archivo?: ArchivoSubido,
  ) {
    return this.authService.actualizarFotoPerfilMovil(usuario, archivo);
  }

  @Patch('movil/cambiar-contrasenia')
  cambiarContraseniaMovil(
    @UsuarioActual() usuario: UsuarioJwt,
    @Body() cambiarContraseniaDto: CambiarContraseniaDto,
  ) {
    return this.authService.cambiarContraseniaMovil(
      usuario,
      cambiarContraseniaDto,
    );
  }

  @Patch('perfil/foto')
  @UseInterceptors(FileInterceptor('archivo'))
  actualizarFotoPerfil(
    @UsuarioActual() usuario: UsuarioJwt,
    @UploadedFile() archivo?: ArchivoSubido,
  ) {
    return this.authService.actualizarFotoPerfil(usuario, archivo);
  }

  @Delete('perfil/foto')
  eliminarFotoPerfil(@UsuarioActual() usuario: UsuarioJwt) {
    return this.authService.eliminarFotoPerfil(usuario);
  }

  @Patch('cambiar-contrasenia')
  cambiarContraseniaPropia(
    @UsuarioActual() usuario: UsuarioJwt,
    @Body() cambiarContraseniaDto: CambiarContraseniaDto,
  ) {
    return this.authService.cambiarContraseniaPropia(
      usuario,
      cambiarContraseniaDto,
    );
  }

  @RolesPermitidos(...ROLES_WEBADMIN)
  @Patch('usuarios/:idUsuario/restablecer-contrasenia')
  restablecerContraseniaUsuario(
    @UsuarioActual() usuario: UsuarioJwt,
    @Param('idUsuario') idUsuario: string,
    @Body() restablecerContraseniaDto: RestablecerContraseniaDto,
  ) {
    return this.authService.restablecerContraseniaUsuario(
      usuario,
      idUsuario,
      restablecerContraseniaDto,
    );
  }
}
