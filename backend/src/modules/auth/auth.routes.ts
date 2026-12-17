import { Router } from 'express';
import { autenticar } from '../../middlewares/autenticar.js';
import { limitarTentativasLogin, type OpcoesLimite } from '../../middlewares/limitarTentativasLogin.js';
import * as authController from './auth.controller.js';

/** Rotas de autenticação. Cada app recebe o próprio contador de tentativas de login. */
export function criarAuthRoutes(limiteLogin?: OpcoesLimite) {
  const authRoutes = Router();
  authRoutes.post('/login', limitarTentativasLogin(limiteLogin), authController.login);
  authRoutes.get('/me', autenticar, authController.me);
  authRoutes.post('/senha', autenticar, authController.trocarSenha);
  return authRoutes;
}
