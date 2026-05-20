'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Pedido extends Model {
    static associate(models) {
      Pedido.belongsTo(models.Usuario, {
        as: 'cliente',
        foreignKey: 'id_usuario',
      });

      Pedido.belongsTo(models.Loja, {
        as: 'loja',
        foreignKey: 'id_loja',
      });

      Pedido.hasMany(models.PedidoItem, {
        as: 'itens',
        foreignKey: 'id_pedido',
      });

      Pedido.hasMany(models.Pagamento, {
        as: 'pagamentos',
        foreignKey: 'id_pedido',
      });
    }
  }

  Pedido.init(
    {
      id: {
        type: DataTypes.BIGINT,
        autoIncrement: true,
        primaryKey: true,
      },
      numero: {
        type: DataTypes.STRING(40),
        allowNull: false,
      },
      id_usuario: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      id_loja: {
        type: DataTypes.BIGINT,
        allowNull: false,
      },
      status: {
        type: DataTypes.ENUM('pendente', 'pago', 'cancelado'),
        allowNull: false,
      },
      subtotal: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
      },
      desconto: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
      },
      frete: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
      },
      total: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
      },
      pago_em: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      cancelado_em: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      criado_em: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      atualizado_em: {
        type: DataTypes.DATE,
        allowNull: false,
      },
    },
    {
      sequelize,
      modelName: 'Pedido',
      tableName: 'pedidos',
      timestamps: false,
    }
  );

  return Pedido;
};
