import { useCallback, useState } from "react";

import {

  ActivityIndicator,

  Alert,

  FlatList,

  RefreshControl,

  StyleSheet,

  Text,

  View,

} from "react-native";

import { useFocusEffect } from "@react-navigation/native";

import { cancelOrder, listOrders } from "../api";

import { EmptyState } from "../components/EmptyState";

import { ErrorBanner } from "../components/ErrorBanner";

import { OrderCard } from "../components/OrderCard";
import { PageHeader } from "../components/PageHeader";

import type { OrdersScreenProps } from "../navigation/types";

import { screenLayout } from "../styles/screenLayout";

import type { Order } from "../types";

import { colors, spacing } from "../theme";



export function OrdersScreen({ navigation }: OrdersScreenProps) {

  const [orders, setOrders] = useState<Order[]>([]);

  const [total, setTotal] = useState(0);

  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);

  const [loadingMore, setLoadingMore] = useState(false);

  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");



  const load = useCallback(async (pageToLoad: number, append: boolean, silent = false) => {

    if (append) setLoadingMore(true);

    else if (!silent) setLoading(true);

    setError("");

    try {

      const result = await listOrders({ page: pageToLoad, limit: 30 });

      setTotal(result.total);

      setPage(result.page);

      setOrders((prev) => (append ? [...prev, ...result.items] : result.items));

    } catch (err) {

      setError(err instanceof Error ? err.message : "Erro ao carregar pedidos");

    } finally {

      setLoading(false);

      setLoadingMore(false);

      setRefreshing(false);

    }

  }, []);



  useFocusEffect(

    useCallback(() => {

      load(1, false);

    }, [load])

  );



  const hasMore = orders.length < total;

  function handleCancel(order: Order) {
    Alert.alert("Cancelar pedido", `Cancelar pedido #${order.id}?`, [
      { text: "Não", style: "cancel" },
      {
        text: "Sim",
        style: "destructive",
        onPress: async () => {
          try {
            await cancelOrder(order.id);
            load(1, false, true);
          } catch (err) {
            setError(err instanceof Error ? err.message : "Erro ao cancelar pedido");
          }
        },
      },
    ]);
  }

  const listHeader = (

    <View style={screenLayout.listHeader}>

      <ErrorBanner message={error} />

    </View>

  );



  return (

    <View style={screenLayout.root}>

      <PageHeader title="Pedidos" subtitle={`${total.toLocaleString("pt-BR")} registrados · operação rápida`} />



      {loading && orders.length === 0 ? (

        <View style={styles.loadingWrap}>

          {listHeader}

          <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.xxl }} />

        </View>

      ) : (

        <FlatList

          style={screenLayout.list}

          data={orders}

          keyExtractor={(item) => String(item.id)}

          ListHeaderComponent={listHeader}

          renderItem={({ item }) => (

            <OrderCard

              order={item}

              showCustomer

              onCancel={
                item.status !== "cancelado" && item.status !== "entregue"
                  ? () => handleCancel(item)
                  : undefined
              }

              onPress={() => {

                if (item.customer?.id) {

                  navigation.navigate("CustomerDetail", { customerId: item.customer.id });

                }

              }}

            />

          )}

          refreshControl={

            <RefreshControl

              refreshing={refreshing}

              onRefresh={() => {

                setRefreshing(true);

                load(1, false, true);

              }}

              tintColor={colors.primary}

            />

          }

          onEndReached={() => {

            if (!loadingMore && hasMore && !loading) {

              load(page + 1, true, true);

            }

          }}

          onEndReachedThreshold={0.4}

          ListFooterComponent={

            loadingMore ? (

              <ActivityIndicator color={colors.primary} style={{ marginVertical: spacing.lg }} />

            ) : null

          }

          ListEmptyComponent={

            <EmptyState
              title="Nenhum pedido encontrado"
              subtitle="Quando novos pedidos chegarem, eles aparecerão aqui."
              actionLabel="Ir para clientes"
              onAction={() => navigation.navigate("CustomersList")}
            />

          }

          contentContainerStyle={[

            screenLayout.listContent,

            orders.length === 0 && styles.emptyList,

          ]}

        />

      )}

    </View>

  );

}



const styles = StyleSheet.create({
  loadingWrap: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
  emptyList: { flexGrow: 1, justifyContent: "center" },
});


