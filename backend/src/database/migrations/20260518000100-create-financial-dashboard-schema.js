'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('lojas', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.BIGINT,
      },
      nome: {
        type: Sequelize.STRING(160),
        allowNull: false,
      },
      cnpj: {
        type: Sequelize.STRING(18),
        allowNull: true,
        unique: true,
      },
      ativo: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      criado_em: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      atualizado_em: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.createTable('pedidos', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.BIGINT,
      },
      numero: {
        type: Sequelize.STRING(40),
        allowNull: false,
        unique: true,
      },
      id_usuario: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'usuarios',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      id_loja: {
        type: Sequelize.BIGINT,
        allowNull: false,
        references: {
          model: 'lojas',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      status: {
        type: Sequelize.ENUM('pendente', 'pago', 'cancelado'),
        allowNull: false,
        defaultValue: 'pendente',
      },
      subtotal: {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: false,
        defaultValue: 0,
      },
      desconto: {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: false,
        defaultValue: 0,
      },
      frete: {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: false,
        defaultValue: 0,
      },
      total: {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: false,
        defaultValue: 0,
      },
      pago_em: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      cancelado_em: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      criado_em: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      atualizado_em: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.createTable('pedido_itens', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.BIGINT,
      },
      id_pedido: {
        type: Sequelize.BIGINT,
        allowNull: false,
        references: {
          model: 'pedidos',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      id_produto: {
        type: Sequelize.BIGINT,
        allowNull: false,
        references: {
          model: 'produto',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      quantidade: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      preco_unitario: {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: false,
      },
      custo_unitario: {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: false,
        defaultValue: 0,
      },
      total: {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: false,
      },
      criado_em: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.createTable('pagamentos', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.BIGINT,
      },
      id_pedido: {
        type: Sequelize.BIGINT,
        allowNull: false,
        references: {
          model: 'pedidos',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      metodo: {
        type: Sequelize.ENUM('pix', 'cartao_credito', 'cartao_debito', 'boleto', 'dinheiro'),
        allowNull: false,
      },
      status: {
        type: Sequelize.ENUM('pendente', 'pago', 'estornado', 'cancelado'),
        allowNull: false,
        defaultValue: 'pendente',
      },
      valor: {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: false,
      },
      transacao_id: {
        type: Sequelize.STRING(120),
        allowNull: true,
        unique: true,
      },
      pago_em: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      criado_em: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      atualizado_em: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.createTable('metas_financeiras', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.BIGINT,
      },
      id_loja: {
        type: Sequelize.BIGINT,
        allowNull: false,
        references: {
          model: 'lojas',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      ano: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      mes: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      valor_meta: {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: false,
      },
      criado_em: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      atualizado_em: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.createTable('notificacoes_administrativas', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.BIGINT,
      },
      id_loja: {
        type: Sequelize.BIGINT,
        allowNull: false,
        references: {
          model: 'lojas',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      tipo: {
        type: Sequelize.ENUM('queda_vendas', 'meta', 'pagamento', 'estoque'),
        allowNull: false,
      },
      titulo: {
        type: Sequelize.STRING(160),
        allowNull: false,
      },
      mensagem: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      lida: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      criado_em: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('pedidos', ['status', 'pago_em']);
    await queryInterface.addIndex('pedidos', ['id_loja', 'status', 'pago_em']);
    await queryInterface.addIndex('pedido_itens', ['id_pedido']);
    await queryInterface.addIndex('pedido_itens', ['id_produto']);
    await queryInterface.addIndex('pagamentos', ['id_pedido', 'status']);
    await queryInterface.addIndex('metas_financeiras', ['id_loja', 'ano', 'mes'], { unique: true });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('notificacoes_administrativas');
    await queryInterface.dropTable('metas_financeiras');
    await queryInterface.dropTable('pagamentos');
    await queryInterface.dropTable('pedido_itens');
    await queryInterface.dropTable('pedidos');
    await queryInterface.dropTable('lojas');

    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_notificacoes_administrativas_tipo";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_pagamentos_status";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_pagamentos_metodo";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_pedidos_status";');
  },
};
