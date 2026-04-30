const bcrypt = require('bcrypt');

// 🔥 MOCK DO BANCO
jest.mock('pg', () => {
  const mPool = {
    query: jest.fn(),
    connect: jest.fn().mockResolvedValue({ release: jest.fn() }),
    on: jest.fn()
  };
  return { Pool: jest.fn(() => mPool) };
});

const { Pool } = require('pg');
const pool = new Pool();

describe('Testes Unitários - Easy Storage', () => {

  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ==============================
  // HASH
  // ==============================
  test('deve gerar hash da senha', async () => {
    const senha = '123';
    const hash = await bcrypt.hash(senha, 10);

    expect(hash).not.toBe(senha);
    expect(typeof hash).toBe('string');
  });

  // ==============================
  // COMPARAÇÃO CORRETA
  // ==============================
  test('deve validar senha corretamente', async () => {
    const senha = '123';
    const hash = await bcrypt.hash(senha, 10);

    const valid = await bcrypt.compare(senha, hash);

    expect(valid).toBe(true);
  });

  // ==============================
  // COMPARAÇÃO INCORRETA
  // ==============================
  test('deve rejeitar senha incorreta', async () => {
    const senha = '123';
    const hash = await bcrypt.hash(senha, 10);

    const valid = await bcrypt.compare('errada', hash);

    expect(valid).toBe(false);
  });

  // ==============================
  // MOCK BANCO - SUCESSO
  // ==============================
  test('pool.query deve retornar dados corretamente', async () => {
    pool.query.mockResolvedValueOnce({ rows: [{ id: 1 }] });

    const result = await pool.query('SELECT * FROM item');

    expect(pool.query).toHaveBeenCalled();
    expect(result.rows.length).toBe(1);
  });

  // ==============================
  // MOCK BANCO - VAZIO
  // ==============================
  test('pool.query deve retornar vazio', async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });

    const result = await pool.query('SELECT * FROM item');

    expect(result.rows).toEqual([]);
  });

  // ==============================
  // MOCK BANCO - ERRO
  // ==============================
  test('deve lidar com erro do banco', async () => {
    pool.query.mockRejectedValueOnce(new Error('DB ERROR'));

    await expect(pool.query('SELECT * FROM item'))
      .rejects
      .toThrow('DB ERROR');
  });

  // ==============================
  // BCRYPT ERRO
  // ==============================
  test('bcrypt deve lidar com erro', async () => {
    jest.spyOn(bcrypt, 'hash').mockRejectedValueOnce(new Error('fail'));

    await expect(bcrypt.hash('123', 10))
      .rejects
      .toThrow('fail');
  });

});