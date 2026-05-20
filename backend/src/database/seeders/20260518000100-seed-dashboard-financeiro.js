'use strict';

function randomFrom(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function cents(value) {
  return Number(value).toFixed(2);
}

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const [lojasExistentes] = await queryInterface.sequelize.query('SELECT id FROM lojas LIMIT 1');

    if (lojasExistentes.length > 0) {
      return;
    }

    const now = new Date();
    await queryInterface.bulkInsert('lojas', [{
      nome: 'Tres Pescadores Store',
      cnpj: '00.000.000/0001-00',
      ativo: true,
      criado_em: now,
      atualizado_em: now,
    }]);

    const [lojas] = await queryInterface.sequelize.query('SELECT id FROM lojas ORDER BY id ASC LIMIT 1');
    const [produtos] = await queryInterface.sequelize.query(
      'SELECT id, preco_venda, preco_custo FROM produto WHERE ativo = true ORDER BY id ASC LIMIT 12'
    );

    if (!lojas[0] || produtos.length === 0) {
      return;
    }

    const lojaId = lojas[0].id;
    const pedidos = [];
    const itens = [];
    const pagamentos = [];
    const statusList = ['pago', 'pago', 'pago', 'pago', 'pendente', 'cancelado'];
    const metodos = ['pix', 'cartao_credito', 'cartao_debito', 'boleto'];
    let itemId = 1;

    for (let index = 1; index <= 90; index += 1) {
      const status = randomFrom(statusList);
      const createdAt = new Date(now);
      createdAt.setDate(now.getDate() - Math.floor(Math.random() * 120));
      createdAt.setHours(Math.floor(Math.random() * 22), Math.floor(Math.random() * 59), 0, 0);

      const itemCount = 1 + Math.floor(Math.random() * 3);
      let total = 0;
      const selectedItems = [];

      for (let itemIndex = 0; itemIndex < itemCount; itemIndex += 1) {
        const produto = randomFrom(produtos);
        const quantidade = 1 + Math.floor(Math.random() * 4);
        const precoUnitario = Number(produto.preco_venda || 0);
        const custoUnitario = Number(produto.preco_custo || precoUnitario * 0.6);
        const itemTotal = precoUnitario * quantidade;

        selectedItems.push({
          id: itemId,
          id_pedido: index,
          id_produto: produto.id,
          quantidade,
          preco_unitario: cents(precoUnitario),
          custo_unitario: cents(custoUnitario),
          total: cents(itemTotal),
          criado_em: createdAt,
        });
        itemId += 1;
        total += itemTotal;
      }

      const frete = status === 'cancelado' ? 0 : 18.9;
      const desconto = total > 200 ? 12 : 0;
      const orderTotal = Math.max(total + frete - desconto, 0);
      const paidAt = status === 'pago' ? createdAt : null;

      pedidos.push({
        id: index,
        numero: `PED-${String(index).padStart(5, '0')}`,
        id_usuario: null,
        id_loja: lojaId,
        status,
        subtotal: cents(total),
        desconto: cents(desconto),
        frete: cents(frete),
        total: cents(orderTotal),
        pago_em: paidAt,
        cancelado_em: status === 'cancelado' ? createdAt : null,
        criado_em: createdAt,
        atualizado_em: createdAt,
      });

      itens.push(...selectedItems);

      pagamentos.push({
        id: index,
        id_pedido: index,
        metodo: randomFrom(metodos),
        status: status === 'pago' ? 'pago' : status,
        valor: cents(orderTotal),
        transacao_id: `mock-${index}`,
        pago_em: paidAt,
        criado_em: createdAt,
        atualizado_em: createdAt,
      });
    }

    await queryInterface.bulkInsert('pedidos', pedidos);
    await queryInterface.bulkInsert('pedido_itens', itens);
    await queryInterface.bulkInsert('pagamentos', pagamentos);
    await queryInterface.sequelize.query("SELECT setval(pg_get_serial_sequence('pedidos', 'id'), (SELECT MAX(id) FROM pedidos));");
    await queryInterface.sequelize.query("SELECT setval(pg_get_serial_sequence('pedido_itens', 'id'), (SELECT MAX(id) FROM pedido_itens));");
    await queryInterface.sequelize.query("SELECT setval(pg_get_serial_sequence('pagamentos', 'id'), (SELECT MAX(id) FROM pagamentos));");

    await queryInterface.bulkInsert('metas_financeiras', [{
      id_loja: lojaId,
      ano: now.getFullYear(),
      mes: now.getMonth() + 1,
      valor_meta: cents(45000),
      criado_em: now,
      atualizado_em: now,
    }]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('pagamentos', null, {});
    await queryInterface.bulkDelete('pedido_itens', null, {});
    await queryInterface.bulkDelete('pedidos', null, {});
    await queryInterface.bulkDelete('metas_financeiras', null, {});
    await queryInterface.bulkDelete('lojas', { cnpj: '00.000.000/0001-00' }, {});
  },
};
