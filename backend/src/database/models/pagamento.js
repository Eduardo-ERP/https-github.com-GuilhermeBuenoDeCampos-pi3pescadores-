'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Pagamento extends Model {
    static associate(models) {
      Pagamento.belongsTo(models.Pedido, {
        as: 'pedido',
        foreignKey: 'id_pedido',
      });
    }
  }

  Pagamento.init(
    {
      id: {
        type: DataTypes.BIGINT,
        autoIncrement: true,
        primaryKey: true,
      },
      id_pedido: {
        type: DataTypes.BIGINT,
        allowNull: false,
      },
      metodo: {
        type: DataTypes.ENUM('pix', 'cartao_credito', 'cartao_debito', 'boleto', 'dinheiro'),
        allowNull: false,
      },
      status: {
        type: DataTypes.ENUM('pendente', 'pago', 'estornado', 'cancelado'),
        allowNull: false,
      },
      valor: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
      },
      transacao_id: {
        type: DataTypes.STRING(120),
        allowNull: true,
      },
      pago_em: {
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
      modelName: 'Pagamento',
      tableName: 'pagamentos',
      timestamps: false,
    }
  );

  return Pagamento;
};
