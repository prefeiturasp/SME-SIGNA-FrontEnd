"use client";

import React from "react";
import { Card, ConfigProvider, Flex, Typography, theme } from "antd";
import EtapaDesignacao from "./EtapaDesignacao";
import { montarEtapasDesignacao } from "./etapasDesignacao";
import { TEMA_CARTAO_CONFIGURACAO } from "./temaConfiguracaoDesignacao";

const { Title, Text } = Typography;

interface ConfiguracaoDesignacaoProps {
  readonly etapaAtual: number;
  readonly className?: string;
}

function CartaoConfiguracao({ etapaAtual, className }: ConfiguracaoDesignacaoProps) {
  const { token } = theme.useToken();
  const etapas = montarEtapasDesignacao(etapaAtual);

  return (
    <Card
      variant="borderless"
      className={className}
      styles={{ body: { padding: token.paddingLG } }}
      data-testid="configuracao-designacao"
    >
      <Flex vertical gap={16}>
        <Flex vertical gap={8}>
          <Title level={4}>Configuração da designação</Title>
          <Text>Preencha as informações de cada etapa para criar a designação.</Text>
        </Flex>
        <Flex gap={16} wrap>
          {etapas.map((etapa) => (
            <EtapaDesignacao key={etapa.numero} {...etapa} />
          ))}
        </Flex>
      </Flex>
    </Card>
  );
}

const ConfiguracaoDesignacao: React.FC<ConfiguracaoDesignacaoProps> = (props) => {
  return (
    <ConfigProvider theme={TEMA_CARTAO_CONFIGURACAO}>
      <CartaoConfiguracao {...props} />
    </ConfigProvider>
  );
};

export default ConfiguracaoDesignacao;
