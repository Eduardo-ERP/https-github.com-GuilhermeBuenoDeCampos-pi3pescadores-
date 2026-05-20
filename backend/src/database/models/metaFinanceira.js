'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class MetaFinanceira extends Model {}

  MetaFinanceira.init(
    {
      id: {
        type: DataTypes.BIGINT,
        autoIncrement: true,
        primaryKey: true,
      },
      id_loja: {
        type: DataTypes.BIGINT,
        allowNull: false,
      },
      ano: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      mes: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      valor_meta: {
        type: DataTypes.DECIMAL(12, 2),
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
      modelName: 'MetaFinanceira',
      tableName: 'metas_financeiras',
      timestamps: false,
    }
  );

  return MetaFinanceira;
};
