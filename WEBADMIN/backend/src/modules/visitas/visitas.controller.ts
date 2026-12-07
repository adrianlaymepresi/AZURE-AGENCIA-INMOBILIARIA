import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ROLES_SISTEMA,
  ROLES_WEBADMIN,
} from '../../common/constants/roles.constant';
import { RolesPermitidos } from '../../common/decorators/roles.decorator';
import { UsuarioActual } from '../../common/decorators/usuario-actual.decorator';
import { PaginacionQueryDto } from '../../common/dto/paginacion-query.dto';
import type { UsuarioJwt } from '../../common/interfaces/usuario-jwt.interface';
import { ActualizarVisitaDto } from './dto/actualizar-visita.dto';
import { ActualizarVisitaMovilDto } from './dto/actualizar-visita-movil.dto';
import { BuscarAsesoresVisitaDto } from './dto/buscar-asesores-visita.dto';
import { BuscarClientesVisitaDto } from './dto/buscar-clientes-visita.dto';
import { BuscarPropiedadesAsesorVisitaDto } from './dto/buscar-propiedades-asesor-visita.dto';
import { BuscarPropiedadesVisitaMovilDto } from './dto/buscar-propiedades-visita-movil.dto';
import { CalendarioVisitasMovilDto } from './dto/calendario-visitas-movil.dto';
import { CrearVisitaDto } from './dto/crear-visita.dto';
import { CrearVisitaMovilDto } from './dto/crear-visita-movil.dto';
import { DisponibilidadVisitaDto } from './dto/disponibilidad-visita.dto';
import { DisponibilidadVisitaMovilDto } from './dto/disponibilidad-visita-movil.dto';
import { ListarVisitasMovilDto } from './dto/listar-visitas-movil.dto';
import { MarcarAsistenciaMovilDto } from './dto/marcar-asistencia-movil.dto';
import { VisitasService } from './visitas.service';

@RolesPermitidos(...ROLES_WEBADMIN)
@Controller('visitas')
export class VisitasController {
  constructor(private readonly visitasService: VisitasService) {}

  @Get()
  listar(@Query() paginacion: PaginacionQueryDto) {
    return this.visitasService.listar(paginacion);
  }

  @Get('opciones/asesores')
  buscarAsesores(@Query() consulta: BuscarAsesoresVisitaDto) {
    return this.visitasService.buscarAsesores(consulta);
  }

  @Get('opciones/clientes')
  buscarClientes(@Query() consulta: BuscarClientesVisitaDto) {
    return this.visitasService.buscarClientes(consulta);
  }

  @Get('opciones/propiedades')
  buscarPropiedadesAsesor(@Query() consulta: BuscarPropiedadesAsesorVisitaDto) {
    return this.visitasService.buscarPropiedadesAsesor(consulta);
  }

  @Get('disponibilidad')
  consultarDisponibilidad(@Query() consulta: DisponibilidadVisitaDto) {
    return this.visitasService.consultarDisponibilidad(consulta);
  }

  @Get('dashboard')
  obtenerResumenDashboard() {
    return this.visitasService.obtenerResumenDashboard();
  }

  @RolesPermitidos(ROLES_SISTEMA.ASESOR)
  @Get('movil/hoy')
  listarVisitasHoyAsesorMovil(@UsuarioActual() usuario: UsuarioJwt) {
    return this.visitasService.listarVisitasHoyAsesorMovil(usuario);
  }

  @RolesPermitidos(ROLES_SISTEMA.ASESOR)
  @Get('movil')
  listarVisitasMovil(
    @UsuarioActual() usuario: UsuarioJwt,
    @Query() consulta: ListarVisitasMovilDto,
  ) {
    return this.visitasService.listarVisitasMovil(usuario, consulta);
  }

  @RolesPermitidos(ROLES_SISTEMA.ASESOR)
  @Get('movil/calendario')
  listarCalendarioMovil(
    @UsuarioActual() usuario: UsuarioJwt,
    @Query() consulta: CalendarioVisitasMovilDto,
  ) {
    return this.visitasService.listarCalendarioMovil(usuario, consulta);
  }

  @RolesPermitidos(ROLES_SISTEMA.ASESOR)
  @Get('movil/opciones/clientes')
  buscarClientesMovil(@Query() consulta: BuscarClientesVisitaDto) {
    return this.visitasService.buscarClientesMovil(consulta);
  }

  @RolesPermitidos(ROLES_SISTEMA.ASESOR)
  @Get('movil/opciones/propiedades')
  buscarPropiedadesMovil(
    @UsuarioActual() usuario: UsuarioJwt,
    @Query() consulta: BuscarPropiedadesVisitaMovilDto,
  ) {
    return this.visitasService.buscarPropiedadesMovil(usuario, consulta);
  }

  @RolesPermitidos(ROLES_SISTEMA.ASESOR)
  @Get('movil/disponibilidad')
  consultarDisponibilidadMovil(
    @UsuarioActual() usuario: UsuarioJwt,
    @Query() consulta: DisponibilidadVisitaMovilDto,
  ) {
    return this.visitasService.consultarDisponibilidadMovil(usuario, consulta);
  }

  @RolesPermitidos(ROLES_SISTEMA.ASESOR)
  @Get('movil/:idCita')
  obtenerVisitaMovilPorId(
    @UsuarioActual() usuario: UsuarioJwt,
    @Param('idCita') idCita: string,
  ) {
    return this.visitasService.obtenerVisitaMovilPorId(usuario, idCita);
  }

  @RolesPermitidos(ROLES_SISTEMA.ASESOR)
  @Post('movil')
  crearMovil(
    @UsuarioActual() usuario: UsuarioJwt,
    @Body() crearVisitaMovilDto: CrearVisitaMovilDto,
  ) {
    return this.visitasService.crearMovil(usuario, crearVisitaMovilDto);
  }

  @RolesPermitidos(ROLES_SISTEMA.ASESOR)
  @Patch('movil/:idCita/asistencia')
  marcarAsistenciaMovil(
    @UsuarioActual() usuario: UsuarioJwt,
    @Param('idCita') idCita: string,
    @Body() marcarAsistenciaDto: MarcarAsistenciaMovilDto,
  ) {
    return this.visitasService.marcarAsistenciaMovil(
      usuario,
      idCita,
      marcarAsistenciaDto,
    );
  }

  @RolesPermitidos(ROLES_SISTEMA.ASESOR)
  @Patch('movil/:idCita')
  actualizarMovil(
    @UsuarioActual() usuario: UsuarioJwt,
    @Param('idCita') idCita: string,
    @Body() actualizarVisitaMovilDto: ActualizarVisitaMovilDto,
  ) {
    return this.visitasService.actualizarMovil(
      usuario,
      idCita,
      actualizarVisitaMovilDto,
    );
  }

  @RolesPermitidos(ROLES_SISTEMA.ASESOR)
  @Delete('movil/:idCita')
  eliminarMovil(
    @UsuarioActual() usuario: UsuarioJwt,
    @Param('idCita') idCita: string,
  ) {
    return this.visitasService.eliminarMovil(usuario, idCita);
  }

  @Patch('dashboard/confirmadas-vencidas/no-asistio-asesor')
  marcarConfirmadasVencidasComoNoAsistioAsesor() {
    return this.visitasService.marcarConfirmadasVencidasComoNoAsistioAsesor();
  }

  @Get(':idCita')
  obtenerPorId(@Param('idCita') idCita: string) {
    return this.visitasService.obtenerPorId(idCita);
  }

  @Post()
  crear(@Body() crearVisitaDto: CrearVisitaDto) {
    return this.visitasService.crear(crearVisitaDto);
  }

  @Patch(':idCita')
  actualizar(
    @Param('idCita') idCita: string,
    @Body() actualizarVisitaDto: ActualizarVisitaDto,
  ) {
    return this.visitasService.actualizar(idCita, actualizarVisitaDto);
  }

  @Patch(':idCita/confirmar')
  confirmar(@Param('idCita') idCita: string) {
    return this.visitasService.confirmar(idCita);
  }

  @Patch(':idCita/cancelar')
  cancelar(@Param('idCita') idCita: string) {
    return this.visitasService.cancelar(idCita);
  }

  @Patch(':idCita/realizar')
  realizar(@Param('idCita') idCita: string) {
    return this.visitasService.marcarRealizada(idCita);
  }

  @Patch(':idCita/no-asistio-cliente')
  marcarNoAsistioCliente(@Param('idCita') idCita: string) {
    return this.visitasService.marcarNoAsistioCliente(idCita);
  }

  @Patch(':idCita/no-asistio-asesor')
  marcarNoAsistioAsesor(@Param('idCita') idCita: string) {
    return this.visitasService.marcarNoAsistioAsesor(idCita);
  }

  @Patch(':idCita/reactivar')
  reactivar(@Param('idCita') idCita: string) {
    return this.visitasService.reactivar(idCita);
  }

  @Delete(':idCita')
  eliminar(@Param('idCita') idCita: string) {
    return this.visitasService.eliminar(idCita);
  }
}
