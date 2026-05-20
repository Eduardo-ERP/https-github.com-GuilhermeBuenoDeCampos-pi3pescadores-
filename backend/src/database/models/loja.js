'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Loja extends Model {
    static associate(models) {
      Loja.hasMany(models.Pedido, {
        as: 'pedidos',
        foreignKey: 'id_loja',
      });
    }
  }

  Loja.init(
    {
      id: {
        type: DataTypes.BIGINT,
        autoIncrement: true,
        primaryKey: true,
      },
      nome: {
        type: DataTypes.STRING(160),
        allowNull: false,
      },
      cnpj: {
        type: DataTypes.STRING(18),
        allowNull: true,
      },
      ativo: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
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
      modelName: 'Loja',
      tableName: 'lojas',
      timestamps: false,
    }
  );

  return Loja;
};
