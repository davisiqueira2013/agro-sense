import { describe, expect, it } from 'vitest';
import { menuDoPerfil } from '../navigation';
import { formatarMoeda, formatarNumero, lerNumero, paraInputData, rotuloDoDia } from './formatar';
import { permissoes, podeAlterarRegistro } from './permissoes';

describe('RN02 — permissões por perfil na interface', () => {
  it('CTI-23 ADMIN edita e exclui; TÉCNICO só edita; LEITOR só consulta', () => {
    expect(permissoes('ADMIN')).toEqual({ podeEditar: true, podeExcluir: true });
    expect(permissoes('TECNICO')).toEqual({ podeEditar: true, podeExcluir: false });
    expect(permissoes('LEITOR')).toEqual({ podeEditar: false, podeExcluir: false });
  });

  it('CTI-24 o menu Usuários aparece só para ADMIN', () => {
    const ids = (perfil: 'ADMIN' | 'TECNICO' | 'LEITOR') => menuDoPerfil(perfil).map((item) => item.id);
    expect(ids('ADMIN')).toContain('Usuários');
    expect(ids('TECNICO')).not.toContain('Usuários');
    expect(ids('LEITOR')).not.toContain('Usuários');
    expect(ids('LEITOR')).toHaveLength(7);
  });

  it('CTI-25 RN10 — registro do diário: autor técnico ou ADMIN alteram; outro técnico e leitor não', () => {
    expect(podeAlterarRegistro({ id: 2, perfil: 'TECNICO' }, 2)).toBe(true);
    expect(podeAlterarRegistro({ id: 3, perfil: 'TECNICO' }, 2)).toBe(false);
    expect(podeAlterarRegistro({ id: 1, perfil: 'ADMIN' }, 2)).toBe(true);
    expect(podeAlterarRegistro({ id: 2, perfil: 'LEITOR' }, 2)).toBe(false);
  });
});

describe('Formatação em pt-BR', () => {
  it('CTI-26 números e moeda', () => {
    expect(formatarNumero(45.2)).toBe('45,2');
    expect(formatarMoeda(49891.5).replace(/\s/g, ' ')).toBe('R$ 49.891,50');
  });

  it('CTI-27 lê números digitados com vírgula ou ponto e recusa texto', () => {
    expect(lerNumero(' 22,5 ')).toBe(22.5);
    expect(lerNumero('22.5')).toBe(22.5);
    expect(lerNumero('abc')).toBeNaN();
  });

  it('CTI-28 datas relativas: Hoje, Amanhã, Ontem ou a data', () => {
    const em = (dias: number) => {
      const d = new Date();
      d.setDate(d.getDate() + dias);
      return d.toISOString();
    };
    expect(rotuloDoDia(em(0))).toBe('Hoje');
    expect(rotuloDoDia(em(1))).toBe('Amanhã');
    expect(rotuloDoDia(em(-1))).toBe('Ontem');
    expect(rotuloDoDia('2026-01-15T12:00:00')).toBe('15/01/2026');
    expect(paraInputData(new Date(2026, 9, 5))).toBe('2026-10-05');
  });
});
