"use client";

import React from "react";
import { ArrowRightOutlined, LockOutlined } from "@ant-design/icons";
import { Avatar, Card, ConfigProvider, Flex, Typography, theme } from "antd";
import { TEXTOS_STATUS_ETAPA, type Etapa, type StatusEtapa } from "./etapas";
import { TEMAS_ITEM_ETAPA } from "./temaEtapas";

const { Text } = Typography;

interface IconeEtapaProps {
  readonly status: StatusEtapa;
  readonly cor: string;
}

function IconeEtapa({ status, cor }: IconeEtapaProps) {
  const Icone = status === "bloqueada" ? LockOutlined : ArrowRightOutlined;
  return <Icone className="text-base" style={{ color: cor }} data-testid={`icone-etapa-${status}`} />;
}

function ConteudoItemEtapa({ numero, titulo, status }: Etapa) {
  const { token } = theme.useToken();

  return (
    <Card
      size="small"
      variant="outlined"
      className="w-53"
      styles={{ body: { padding: token.paddingXS } }}
      aria-current={status === "ativa" ? "step" : undefined}
      data-testid={`item-etapa-${numero}`}
    >
      <Flex gap={8} align="start">
        <Avatar size="small" className="font-bold" style={{ borderColor: token.colorBorderSecondary }}>
          {numero}
        </Avatar>
        <Flex flex={1} gap={8} align="center" justify="space-between">
          <Flex vertical gap={8}>
            <Text strong style={{ color: token.colorPrimary }}>
              {titulo}
            </Text>
            <Text className="text-xs">{TEXTOS_STATUS_ETAPA[status]}</Text>
          </Flex>
          <IconeEtapa status={status} cor={token.colorPrimary} />
        </Flex>
      </Flex>
    </Card>
  );
}

const ItemEtapa: React.FC<Etapa> = (etapa) => {
  return (
    <ConfigProvider theme={TEMAS_ITEM_ETAPA[etapa.status]}>
      <ConteudoItemEtapa {...etapa} />
    </ConfigProvider>
  );
};

export default ItemEtapa;
