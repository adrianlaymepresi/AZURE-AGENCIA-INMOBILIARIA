'use client';

import { FormEvent, useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { Boton } from '@/src/components/comunes/Boton';
import { InputContrasenia } from '@/src/components/comunes/InputContrasenia';
import { InputTexto } from '@/src/components/comunes/InputTexto';
import { ModalErroresFormulario } from '@/src/components/modales/ModalErroresFormulario';
import { useErroresFormulario } from '@/src/hooks/useErroresFormulario';
import { iniciarSesion, obtenerPerfilSesion } from '@/src/services/auth.service';

export default function LoginPage() {
  const router = useRouter();
  const erroresFormulario = useErroresFormulario();
  const [usuario, setUsuario] = useState('');
  const [contrasenia, setContrasenia] = useState('');
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    let componenteMontado = true;

    async function redirigirSiTieneSesion() {
      try {
        await obtenerPerfilSesion();

        if (componenteMontado) {
          router.replace('/dashboard');
        }
      } catch {
        return;
      }
    }

    void redirigirSiTieneSesion();

    return () => {
      componenteMontado = false;
    };
  }, [router]);

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setCargando(true);

    try {
      await iniciarSesion({
        nombre_usuario: usuario,
        contrasenia,
      });
      erroresFormulario.limpiar();
      router.replace('/dashboard');
      router.refresh();
    } catch (errorDesconocido) {
      erroresFormulario.mostrar(
        errorDesconocido,
        'No se pudo iniciar sesión',
      );
    } finally {
      setCargando(false);
    }
  }

  return (
    <>
      <main className="login">
        <section className="login__presentacion">
          <div className="login__logo-marco">
            <Image
              alt="Logo de la agencia inmobiliaria"
              className="login__logo"
              height={900}
              priority
              src="/legacy-prime-logo.svg"
              width={900}
            />
          </div>
        </section>

        <section className="login__panel" aria-label="Inicio de sesión">
          <form className="login__formulario" onSubmit={manejarEnvio}>
            <div className="login__encabezado-formulario">
              <h2>INICIO DE SESIÓN</h2>
            </div>
            <InputTexto
              etiqueta="Usuario"
              name="usuario"
              value={usuario}
              autoComplete="username"
              required
              placeholder="ADMINUSUARIO"
              ayuda="Obligatorio. Ingresa tu nombre de usuario del sistema."
              onChange={(evento) => setUsuario(evento.target.value)}
            />
            <InputContrasenia
              etiqueta="Contraseña"
              name="contrasenia"
              value={contrasenia}
              autoComplete="current-password"
              required
              placeholder="********"
              ayuda="Obligatorio. Usa tu contraseña de acceso vigente."
              onChange={(evento) => setContrasenia(evento.target.value)}
            />
            <Boton
              type="submit"
              icono={<ArrowRight size={18} />}
              cargando={cargando}
            >
              Iniciar sesión
            </Boton>
          </form>
        </section>
      </main>
      <ModalErroresFormulario
        abierto={erroresFormulario.abierto}
        mensaje={erroresFormulario.mensaje}
        errores={erroresFormulario.errores}
        alCerrar={erroresFormulario.limpiar}
      />
    </>
  );
}
