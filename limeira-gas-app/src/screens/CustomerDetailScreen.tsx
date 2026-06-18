import { useCallback, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { createOrder, getCampaigns, getCustomer, listProducts, updateCustomer, cancelOrder } from "../api";
import { EmptyState } from "../components/EmptyState";
import { ErrorBanner } from "../components/ErrorBanner";
import { LoadingView } from "../components/LoadingView";
import { OrderCard } from "../components/OrderCard";
import { createInitialOrderItem, OrderItemsEditor, type DraftOrderItem } from "../components/OrderItemsEditor";
import { PageHeader } from "../components/PageHeader";
import { PrimaryButton } from "../components/PrimaryButton";
import { SectionCard, FieldLabel } from "../components/SectionCard";
import { StatusBadge } from "../components/StatusBadge";
import { MchatTagList } from "../components/MchatTagList";
import { FilterChips } from "../components/FilterChips";
import { CUSTOMER_STATUSES } from "../constants";
import type { CustomerDetailScreenProps } from "../navigation/types";
import type { Customer, Product } from "../types";
import { getCustomerMchatTags, getCustomerSheetSources } from "../utils/mchatTags";
import { formStyles } from "../styles/forms";
import { screenLayout } from "../styles/screenLayout";
import { colors, spacing, typography } from "../theme";

export function CustomerDetailScreen({ route, navigation }: CustomerDetailScreenProps) {
  const { customerId, campaignDraft } = route.params;
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [orderItems, setOrderItems] = useState<DraftOrderItem[]>([]);
  const [catalogProducts, setCatalogProducts] = useState<Product[]>([]);
  const [notes, setNotes] = useState("");
  const [address, setAddress] = useState("");
  const [campaignScheduled, setCampaignScheduled] = useState("");
  const [campaignDispatched, setCampaignDispatched] = useState(false);
  const [knownCampaigns, setKnownCampaigns] = useState<string[]>([]);
  const [clientStatus, setClientStatus] = useState("nao_classificado");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getCustomer(customerId);
      setCustomer(data);
      setNotes(data.notes || "");
      setAddress(data.addressClean || "");
      setCampaignScheduled(data.campaignScheduled || campaignDraft || "");
      setCampaignDispatched(Boolean(data.campaignDispatched));
      setClientStatus(data.status);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar cliente");
    } finally {
      setLoading(false);
    }
  }, [customerId, campaignDraft]);

  useFocusEffect(
    useCallback(() => {
      load();
      getCampaigns()
        .then((result) => setKnownCampaigns(result.items.map((item) => item.name)))
        .catch(() => {});
      listProducts({ active: true })
        .then((result) => {
          setCatalogProducts(result.items);
          if (result.items.length > 0 && orderItems.length === 0) {
            setOrderItems([createInitialOrderItem(result.items[0])]);
          }
        })
        .catch(() => setCatalogProducts([]));
    }, [load])
  );

  async function handleSave() {
    if (!customer) return;
    setSaving(true);
    setError("");
    try {
      const updated = await updateCustomer(customer.id, {
        addressClean: address.trim() || null,
        notes: notes.trim() || null,
        status: clientStatus,
        optOut: customer.optOut,
        allowsMessages: customer.allowsMessages,
        campaignScheduled: campaignScheduled.trim() || null,
        campaignDispatched,
      });
      setCustomer({ ...customer, ...updated, orders: customer.orders });
      Alert.alert("Salvo", "Dados do cliente atualizados.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar");
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateOrder() {
    if (!customer || orderItems.length === 0) return;
    setSaving(true);
    setError("");
    try {
      const totalAmount = orderItems.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
      await createOrder({
        customerId: customer.id,
        paymentMethod: "dinheiro",
        totalAmount,
        items: orderItems.map((item) => ({
          productId: item.productId || undefined,
          product: item.productName,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
        })),
      });
      await load();
      if (catalogProducts[0]) setOrderItems([createInitialOrderItem(catalogProducts[0])]);
      Alert.alert("Pedido registrado", "Pedido criado com sucesso.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao criar pedido");
    } finally {
      setSaving(false);
    }
  }

  async function handleCancelOrder(orderId: number) {
    Alert.alert("Cancelar pedido", "Deseja cancelar este pedido?", [
      { text: "Não", style: "cancel" },
      {
        text: "Sim, cancelar",
        style: "destructive",
        onPress: async () => {
          setSaving(true);
          try {
            await cancelOrder(orderId);
            await load();
            Alert.alert("Pedido cancelado");
          } catch (err) {
            setError(err instanceof Error ? err.message : "Erro ao cancelar pedido");
          } finally {
            setSaving(false);
          }
        },
      },
    ]);
  }

  async function toggleOptOut(value: boolean) {
    if (!customer) return;
    setCustomer({ ...customer, optOut: value });
    try {
      await updateCustomer(customer.id, { optOut: value });
    } catch {
      setCustomer({ ...customer, optOut: !value });
      setError("Erro ao atualizar opt-out");
    }
  }

  if (loading && !customer) {
    return (
      <View style={screenLayout.root}>
        <PageHeader title="Cliente" subtitle="Carregando..." onBack={() => navigation.goBack()} />
        <LoadingView label="Carregando cliente..." />
      </View>
    );
  }

  if (!customer) {
    return (
      <View style={screenLayout.root}>
        <PageHeader title="Cliente" onBack={() => navigation.goBack()} />
        <View style={screenLayout.scrollContent}>
          <ErrorBanner message={error || "Cliente não encontrado"} />
        </View>
      </View>
    );
  }

  const displayName = customer.personName || customer.name || "Sem nome";
  const mchatTags = getCustomerMchatTags(customer);
  const sheetSources = getCustomerSheetSources(customer.sources);

  return (
    <View style={screenLayout.root}>
      <PageHeader
        title={displayName}
        subtitle={customer.phoneNormalized}
        onBack={() => navigation.goBack()}
      />
      <ScrollView style={screenLayout.scroll} contentContainerStyle={screenLayout.scrollContent}>
        <ErrorBanner message={error} />

        <SectionCard title="Perfil">
          <View style={styles.row}>
            <StatusBadge status={clientStatus} />
            <Text style={styles.score}>Pontuação {customer.score}</Text>
          </View>
          <FieldLabel>Classificação</FieldLabel>
          <FilterChips options={CUSTOMER_STATUSES} value={clientStatus} onChange={setClientStatus} />
          {customer.city ? <Text style={styles.meta}>{customer.city}</Text> : null}
          {customer.optOut ? (
            <Text style={styles.warn}>Opt-out: não enviar campanhas</Text>
          ) : null}
        </SectionCard>

        <SectionCard title="Etiquetas MChat">
          <MchatTagList tags={mchatTags} />
          <Text style={styles.hint}>
            Etiquetas vindas do MChat/planilha. Futuro: sync automático com MChat.
          </Text>
          {sheetSources.length > 0 ? (
            <Text style={styles.sources}>Origem planilha: {sheetSources.join(", ")}</Text>
          ) : null}
        </SectionCard>

        <SectionCard title="Campanha MChat">
          <FieldLabel>Campanha agendada</FieldLabel>
          <TextInput
            style={formStyles.input}
            value={campaignScheduled}
            onChangeText={setCampaignScheduled}
            placeholder="Ex: Quinta - 18/06"
            placeholderTextColor={colors.textMuted}
          />
          {knownCampaigns.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
              {knownCampaigns.map((name) => {
                const active = campaignScheduled === name;
                return (
                  <Pressable
                    key={name}
                    style={[formStyles.chip, active && formStyles.chipActive]}
                    onPress={() => setCampaignScheduled(name)}
                  >
                    <Text style={[formStyles.chipText, active && formStyles.chipTextActive]}>{name}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : null}
          {campaignDraft && !customer.campaignScheduled ? (
            <Text style={styles.hint}>
              Modo adicionar campanha: "{campaignDraft}" pré-preenchido. Salve para confirmar.
            </Text>
          ) : null}
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Disparo já enviado</Text>
            <Switch
              value={campaignDispatched}
              onValueChange={setCampaignDispatched}
              trackColor={{ true: colors.success, false: colors.border }}
              disabled={!campaignScheduled.trim()}
            />
          </View>
          {customer.campaignDispatchedAt ? (
            <Text style={styles.meta}>
              Enviado em: {new Date(customer.campaignDispatchedAt).toLocaleString("pt-BR")}
            </Text>
          ) : campaignScheduled.trim() && !campaignDispatched ? (
            <Text style={styles.pendingHint}>Pendente de disparo MChat</Text>
          ) : null}
        </SectionCard>

        <SectionCard title="Endereço e observações">
          <FieldLabel>Endereço</FieldLabel>
          <TextInput
            style={[formStyles.input, formStyles.inputMultiline]}
            value={address}
            onChangeText={setAddress}
            placeholder="Rua, número, bairro"
            placeholderTextColor={colors.textMuted}
            multiline
          />
          <FieldLabel>Observações</FieldLabel>
          <TextInput
            style={[formStyles.input, formStyles.inputMultiline]}
            value={notes}
            onChangeText={setNotes}
            placeholder="Anotações do atendimento"
            placeholderTextColor={colors.textMuted}
            multiline
          />
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Opt-out (SAIR)</Text>
            <Switch
              value={customer.optOut}
              onValueChange={toggleOptOut}
              trackColor={{ true: colors.danger, false: colors.border }}
            />
          </View>
          <PrimaryButton label="Salvar alterações" onPress={handleSave} disabled={saving} />
        </SectionCard>

        <SectionCard title="Novo pedido">
          <OrderItemsEditor
            products={catalogProducts}
            items={orderItems}
            onChange={setOrderItems}
            disabled={saving}
          />
          <PrimaryButton label="Registrar pedido" onPress={handleCreateOrder} disabled={saving || orderItems.length === 0} />
        </SectionCard>

        <SectionCard title="Pedidos recentes">
          {(customer.orders || []).length === 0 ? (
            <EmptyState
              title="Nenhum pedido ainda"
              subtitle="Registre o primeiro pedido acima."
              icon="receipt-outline"
              showIcon={false}
            />
          ) : (
            (customer.orders || []).map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                onCancel={
                  order.status !== "cancelado" && order.status !== "entregue"
                    ? () => handleCancelOrder(order.id)
                    : undefined
                }
              />
            ))
          )}
        </SectionCard>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    flexWrap: "wrap",
  },
  score: { ...typography.bodyStrong, color: colors.textSecondary },
  meta: { color: colors.textSecondary, marginTop: spacing.sm },
  warn: { color: colors.danger, fontWeight: "700", marginTop: spacing.md },
  hint: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: spacing.md,
    lineHeight: 18,
  },
  sources: {
    color: colors.textSecondary,
    fontSize: 11,
    marginTop: spacing.sm,
  },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
  switchLabel: { fontSize: 14, color: colors.text, fontWeight: "600" },
  chipRow: { marginBottom: spacing.sm, marginTop: spacing.xs },
  pendingHint: { color: colors.warning, fontWeight: "700", marginTop: spacing.sm },
});
