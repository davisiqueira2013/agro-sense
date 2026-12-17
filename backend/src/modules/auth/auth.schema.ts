import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Informe um e-mail válido'),
  senha: z.string().min(1, 'Informe a senha'),
});

export type LoginEntrada = z.infer<typeof loginSchema>;

/** Corpo de POST /auth/senha — o próprio usuário troca a senha. */
export const trocarSenhaSchema = z
  .object({
    senhaAtual: z.string({ message: 'Informe a senha atual' }).min(1, 'Informe a senha atual'),
    novaSenha: z.string({ message: 'Informe a nova senha' }).min(8, 'A senha deve ter no mínimo 8 caracteres').max(72, 'Senha muito longa'),
  })
  .refine((d) => d.novaSenha !== d.senhaAtual, { path: ['novaSenha'], message: 'A nova senha precisa ser diferente da atual' });

export type TrocarSenhaEntrada = z.infer<typeof trocarSenhaSchema>;
