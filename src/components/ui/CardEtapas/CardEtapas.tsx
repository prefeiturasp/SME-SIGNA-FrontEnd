"use client";

import React from "react";
import { Card, ConfigProvider, Flex, Typography, theme } from "antd";
import ItemEtapa from "./ItemEtapa";
import { montarEtapas } from "./etapas";
import { TEMA_CARD_ETAPAS } from "./temaEtapas";

const { Title, Text } = Typography;

export interface CardEtapasProps {
  readonly titulo: string;
  readonly descricao?: string;
  readonly etapas: readonly string[];
  readonly etapaAtual: number;
  readonly className?: string;
}

function ConteudoCardEtapas({ titulo, descricao, etapas, etapaAtual, className }: CardEtapasProps) {
  const { token } = theme.useToken();
  const itensEtapa = montarEtapas(etapas, etapaAtual);

  return (
    <Card
      variant="borderless"
      className={className}
      styles={{ body: { padding: token.paddingLG } }}
      data-testid="card-etapas"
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

const CardEtapas: React.FC<CardEtapasProps> = (props) => {
  return (
    <ConfigProvider theme={TEMA_CARD_ETAPAS}>
      <ConteudoCardEtapas {...props} />
    </ConfigProvider>
  );
};

export default CardEtapas;
