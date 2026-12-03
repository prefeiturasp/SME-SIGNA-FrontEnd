"use client";

import React from "react";
import { Card, ConfigProvider, Flex, Typography, theme } from "antd";
import ItemEtapa from "./ItemEtapa";
import { montarEtapas } from "./etapas";
import { TEMA_CARTAO_ETAPAS } from "./temaEtapas";

const { Title, Text } = Typography;

export interface CartaoEtapasProps {
  readonly titulo: string;
  readonly descricao?: string;
  readonly etapas: readonly string[];
  readonly etapaAtual: number;
  readonly className?: string;
}

function ConteudoCartaoEtapas({ titulo, descricao, etapas, etapaAtual, className }: CartaoEtapasProps) {
  const { token } = theme.useToken();
  const itensEtapa = montarEtapas(etapas, etapaAtual);

  return (
    <Card
      variant="borderless"
      className={className}
      styles={{ body: { padding: token.paddingLG } }}
      data-testid="cartao-etapas"
    >
      <Flex vertical gap={16}>
        <Flex vertical gap={8}>
          <Title level={4}>{titulo}</Title>
          {descricao && <Text>{descricao}</Text>}
        </Flex>
        <Flex gap={16} wrap>
          {itensEtapa.map((etapa) => (
            <ItemEtapa key={etapa.numero} {...etapa} />
          ))}
        </Flex>
      </Flex>
    </Card>
  );
}

const CartaoEtapas: React.FC<CartaoEtapasProps> = (props) => {
  return (
    <ConfigProvider theme={TEMA_CARTAO_ETAPAS}>
      <ConteudoCartaoEtapas {...props} />
    </ConfigProvider>
  );
};

export default CartaoEtapas;
