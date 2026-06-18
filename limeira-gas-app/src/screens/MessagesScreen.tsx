import { useCallback, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { listMessages } from "../api";
import { EmptyState } from "../components/EmptyState";
import { ListRowCard } from "../components/ListRowCard";
import { SectionCard } from "../components/SectionCard";
import { TopBar } from "../components/TopBar";
import { MESSAGE_TEMPLATES } from "../constants";
import type { MessagesScreenProps } from "../navigation/types";
import { screenLayout } from "../styles/screenLayout";
import type { Message } from "../types";
import { colors, spacing, typography } from "../theme";

export function MessagesScreen(_props: MessagesScreenProps) {
  const [items, setItems] = useState<Message[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const result = await listMessages({ page: 1 });
      setItems(result.items);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <View style={screenLayout.root}>
      <TopBar title="Mensagens" subtitle="Histórico e modelos prontos para enviar" />
      <FlatList
        style={screenLayout.list}
        data={items}
        keyExtractor={(item) => String(item.id)}
        ListHeaderComponent={
          <View style={styles.header}>
            <SectionCard title="Modelos">
              <Text style={styles.templateLabel}>Recompra</Text>
              <Text style={styles.template}>{MESSAGE_TEMPLATES.recompra}</Text>
              <Text style={styles.templateLabel}>Cadastro</Text>
              <Text style={styles.template}>{MESSAGE_TEMPLATES.cadastro}</Text>
            </SectionCard>
          </View>
        }
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} tintColor={colors.primary} />}
        ListEmptyComponent={
          <EmptyState
            title="Sem histórico"
            subtitle="Copie mensagens na tela Recompra ou registre envios."
            icon="chatbubbles-outline"
          />
        }
        renderItem={({ item }) => (
          <ListRowCard>
            <Text style={styles.customer}>
              {item.customer?.personName || item.customer?.name || `#${item.customerId}`}
            </Text>
            <Text style={styles.body} numberOfLines={3}>
              {item.body}
            </Text>
            <Text style={styles.meta}>
              {item.status} · {item.channel}
            </Text>
          </ListRowCard>
        )}
        contentContainerStyle={screenLayout.listContent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingTop: spacing.lg },
  templateLabel: {
    ...typography.label,
    color: colors.textSecondary,
    marginTop: spacing.sm,
    textTransform: "uppercase",
  },
  template: { color: colors.text, fontSize: 13, lineHeight: 20, marginTop: spacing.xs },
  customer: { ...typography.heading, fontSize: 15 },
  body: { color: colors.textSecondary, marginTop: spacing.sm, fontSize: 13, lineHeight: 20 },
  meta: { color: colors.textMuted, fontSize: 11, marginTop: spacing.sm },
});
