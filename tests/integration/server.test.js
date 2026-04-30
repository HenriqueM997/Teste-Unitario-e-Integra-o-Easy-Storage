const request = require('supertest');
const app = require('../../server');

//  MOCK DO BANCO
jest.mock('pg', () => {
  const mPool = {
    query: jest.fn(),
    connect: jest.fn().mockResolvedValue({
      release: jest.fn()
    }),
    on: jest.fn()
  };
  return { Pool: jest.fn(() => mPool) };
});

const { Pool } = require('pg');
const pool = new Pool();

describe('API Easy Storage', () => {

  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ==============================
  // TESTE BÁSICO
  // ==============================
  test('GET /ping deve responder ok', async () => {
    const res = await request(app).get('/ping');

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });

  // ==============================
  // CADASTRO
  // ==============================
  test('POST /cadastro - sucesso', async () => {
    pool.query
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({});

    const res = await request(app)
      .post('/cadastro')
      .send({ nome: 'Teste', email: 'teste@email.com', senha: '123' });

    expect(res.statusCode).toBe(201);
  });

  test('POST /cadastro - email já existe', async () => {
    pool.query.mockResolvedValueOnce({ rows: [{}] });

    const res = await request(app)
      .post('/cadastro')
      .send({ nome: 'Teste', email: 'teste@email.com', senha: '123' });

    expect(res.statusCode).toBe(400);
  });

  // ==============================
  // LOGIN
  // ==============================
  test('POST /login - usuário não existe', async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });

    const res = await request(app)
      .post('/login')
      .send({ email: 'x', senha: '123' });

    expect(res.statusCode).toBe(400);
  });

  test('POST /login - senha incorreta', async () => {
    const bcrypt = require('bcrypt');

    pool.query.mockResolvedValueOnce({
      rows: [{ senha: 'hash_fake' }]
    });

    jest.spyOn(bcrypt, 'compare').mockResolvedValue(false);

    const res = await request(app)
      .post('/login')
      .send({ email: 'x', senha: 'errada' });

    expect(res.statusCode).toBe(401);
  });

  // ==============================
  // ITEM GET
  // ==============================
  test('GET /api/item', async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });

    const res = await request(app).get('/api/item');

    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  test('GET /api/item - erro no banco', async () => {
    pool.query.mockRejectedValueOnce(new Error('DB error'));

    const res = await request(app).get('/api/item');

    expect(res.statusCode).toBe(500);
  });

  // ==============================
  // ITEM POST
  // ==============================
  test('POST /api/item', async () => {
    pool.query.mockResolvedValueOnce({
      rows: [{ id_item: 1 }]
    });

    const res = await request(app)
      .post('/api/item')
      .send({ codigo: '1', nome: 'item', descricao: 'desc', condicao: 'novo' });

    expect(res.statusCode).toBe(201);
  });

  // ==============================
  // ITEM PUT
  // ==============================
  test('PUT /api/item/:id - não encontrado', async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });

    const res = await request(app)
      .put('/api/item/1')
      .send({ codigo: '1', nome: 'x', descricao: 'x', condicao: 'x' });

    expect(res.statusCode).toBe(404);
  });

  // ==============================
  // ITEM DELETE
  // ==============================
  test('DELETE /api/item/:id - não encontrado', async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });

    const res = await request(app).delete('/api/item/1');

    expect(res.statusCode).toBe(404);
  });

  test('DELETE /api/item/:id - sucesso', async () => {
    pool.query
      .mockResolvedValueOnce({ rows: [{}] })
      .mockResolvedValueOnce({});

    const res = await request(app).delete('/api/item/1');

    expect(res.statusCode).toBe(200);
  });

  // ==============================
  // RELATÓRIO
  // ==============================
  test('GET /api/relatorio/itens-mes', async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });

    const res = await request(app).get('/api/relatorio/itens-mes');

    expect(res.statusCode).toBe(200);
  });

  // ==============================
  // PDF
  // ==============================
  test('GET /api/relatorio/exportar/tipo-invalido', async () => {
    const res = await request(app).get('/api/relatorio/exportar/x');

    expect(res.statusCode).toBe(400);
  });

  test('GET /api/relatorio/exportar/itens', async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });

    const res = await request(app)
      .get('/api/relatorio/exportar/itens');

    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toContain('application/pdf');
  });

  // ==============================
  // DASHBOARD
  // ==============================
  test('GET /api/dashboard/estatisticas', async () => {
    pool.query
      .mockResolvedValueOnce({ rows: [{ count: '10' }] })
      .mockResolvedValueOnce({ rows: [{ total: 5 }] })
      .mockResolvedValueOnce({ rows: [{ count: '2' }] })
      .mockResolvedValueOnce({ rows: [{ count: '3' }] })
      .mockResolvedValueOnce({ rows: [] });

    const res = await request(app).get('/api/dashboard/estatisticas');

    expect(res.statusCode).toBe(200);
  });

});
