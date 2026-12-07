import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
} from 'class-validator';

const FECHA_MINIMA = '1900-01-01';

function esFechaNacimientoValida(valor: unknown) {
  if (typeof valor !== 'string' || !valor) {
    return false;
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    return false;
  }

  const fecha = new Date(`${valor}T00:00:00.000Z`);
  const fechaMinima = new Date(`${FECHA_MINIMA}T00:00:00.000Z`);
  const hoy = new Date();
  const hoyUtc = new Date(
    Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth(), hoy.getUTCDate()),
  );

  if (Number.isNaN(fecha.getTime())) {
    return false;
  }

  return (
    fecha.toISOString().slice(0, 10) === valor &&
    fecha >= fechaMinima &&
    fecha <= hoyUtc
  );
}

export function FechaNacimientoValida(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'fechaNacimientoValida',
      target: object.constructor,
      propertyName,
      options: {
        message:
          'La fecha de nacimiento debe estar entre 1900-01-01 y la fecha actual',
        ...validationOptions,
      },
      validator: {
        validate(value: unknown, args: ValidationArguments) {
          void args;
          return esFechaNacimientoValida(value);
        },
      },
    });
  };
}
