import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
} from "@react-pdf/renderer";

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontSize: 10,
    fontFamily: "Helvetica",
  },
  title: {
    fontSize: 18,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 10,
    color: "#666",
    marginBottom: 24,
  },
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "bold",
    marginBottom: 6,
  },
  row: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: "#ddd",
    paddingVertical: 4,
  },
  rowHeader: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#333",
    paddingVertical: 4,
    fontWeight: "bold",
  },
  col1: { width: "32%" },
  col2: { width: "14%" },
  col3: { width: "12%" },
  col4: { width: "14%" },
  col5: { width: "12%" },
  col6: { width: "16%" },
  totals: {
    marginTop: 16,
    alignItems: "flex-end",
  },
  totalRow: {
    flexDirection: "row",
    width: 200,
    justifyContent: "space-between",
    marginBottom: 4,
  },
  totalLabel: { fontWeight: "bold" },
  note: {
    marginTop: 24,
    fontSize: 9,
    color: "#666",
  },
  footer: {
    position: "absolute",
    bottom: 30,
    left: 40,
    right: 40,
    fontSize: 8,
    color: "#888",
  },
});

export interface QuoteItemRow {
  productName: string;
  sku?: string;
  variantName?: string;
  areaM2: number;
  pricePerM2: number;
  wasteFactor: number;
  volumeDiscount: number;
  subtotal: number;
}

export interface QuotePdfProps {
  customerName: string;
  email: string;
  phone: string;
  items: QuoteItemRow[];
  subtotal: number;
  tax: number;
  total: number;
  date: string;
}

export function QuotePdfDocument({
  customerName,
  email,
  phone,
  items,
  subtotal,
  tax,
  total,
  date,
}: QuotePdfProps) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>Cotización</Text>
        <Text style={styles.subtitle}>Paneles MX — Materiales para interiorismo</Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Datos del cliente</Text>
          <Text>Nombre: {customerName}</Text>
          <Text>Email: {email}</Text>
          <Text>Teléfono: {phone}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Detalle</Text>
          <View style={styles.rowHeader}>
            <Text style={styles.col1}>Producto</Text>
            <Text style={styles.col2}>SKU</Text>
            <Text style={styles.col3}>m²</Text>
            <Text style={styles.col4}>Precio/m²</Text>
            <Text style={styles.col5}>Desc.</Text>
            <Text style={styles.col6}>Subtotal</Text>
          </View>
          {items.map((item, i) => (
            <View key={i} style={styles.row}>
              <Text style={styles.col1}>
                {item.productName}
                {item.variantName ? ` - ${item.variantName}` : ""}
              </Text>
              <Text style={styles.col2}>{item.sku || "—"}</Text>
              <Text style={styles.col3}>{item.areaM2.toFixed(2)}</Text>
              <Text style={styles.col4}>
                ${item.pricePerM2.toFixed(2)}
              </Text>
              <Text style={styles.col5}>{item.volumeDiscount}%</Text>
              <Text style={styles.col6}>
                ${item.subtotal.toFixed(2)}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.totals}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Subtotal</Text>
            <Text>${subtotal.toFixed(2)} MXN</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>IVA (16%)</Text>
            <Text>${tax.toFixed(2)} MXN</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text>${total.toFixed(2)} MXN</Text>
          </View>
        </View>

        <Text style={styles.note}>
          Cotización válida por 15 días. El envío se cotiza por separado.
        </Text>
        <Text style={styles.note}>
          Fecha de emisión: {date}
        </Text>

        <View style={styles.footer}>
          <Text>Paneles MX — contacto@panelesmx.com</Text>
        </View>
      </Page>
    </Document>
  );
}
