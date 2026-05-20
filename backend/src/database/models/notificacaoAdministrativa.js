'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class NotificacaoAdministrativa extends Model {}

  NotificacaoAdministrativa.init(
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
      tipo: {
        type: DataTypes.ENUM('queda_vendas', 'meta', 'pagamento', 'estoque'),
        allowNull: false,
      },
      titulo: {
        type: DataTypes.STRING(160),
        allowNull: false,
      },
      mensagem: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      lida: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
      },
      criado_em: {
        type: DataTypes.DATE,
        allowNull: false,
      },
    },
    {
      sequelize,
      modelName: 'NotificacaoAdministrativa',
      tableName: 'notificacoes_administrativas',
      timestamps: false,
    }
  );

  return NotificacaoAdministrativa;
};
