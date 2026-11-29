import { registerAs } from '@nestjs/config';

export default registerAs('jwt', () => {
  const secret = process.env.JWT_SECRET;
  if (process.env.NODE_ENV === 'production' && !secret) {
    throw new Error('JWT_SECRET es obligatorio en producción.');
  }

  return {
    secret: secret ?? 'sapay-dev-secret-change-me',
    expiresIn: process.env.JWT_EXPIRES_IN ?? '12h'
  };
});