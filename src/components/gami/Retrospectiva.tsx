import { Sparkles } from "lucide-react-native";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { CompartilharSheet, podeCompartilhar, type Compartilhavel } from "@/components/gami/Compartilhar";
import { useRetrospectiva } from "@/hooks/useGamification";
import { colors, shadow } from "@/theme/tokens";

// Entrada da retrospectiva "Meu ano em cor" (03/12/2026, pedido do Leandro). Aparece em dezembro e
// janeiro (anoDaRetrospectiva), só para quem avaliou algum lugar no ano e só em build que sabe gerar a
// imagem do story (podeCompartilhar): em build antiga o cartão some calado.

export function RetrospectivaCard({ compacto = false }: { compacto?: boolean }) {
  const { data: r } = useRetrospectiva();
  const [c, setC] = useState<Compartilhavel | null>(null);
  if (!r || r.lugares < 1 || !podeCompartilhar()) return null;
  const abrir = () => setC({ tipo: "retrospectiva", r });

  return (
    <>
      {compacto ? (
        <Pressable
          onPress={abrir}
          className="flex-row items-center gap-3 rounded-3xl bg-solid p-4 active:opacity-80"
          style={shadow.card}
          accessibilityRole="button"
        >
          <View className="h-10 w-10 items-center justify-center rounded-full bg-night">
            <Sparkles color={colors.yellow} size={18} />
          </View>
          <View className="flex-1">
            <Text className="font-body-bold text-[15px] text-ink">Retrospectiva {r.ano}</Text>
            <Text className="font-body text-[13px] text-muted">
              {r.lugares} {r.lugares === 1 ? "lugar irisado" : "lugares irisados"} · gerar story
            </Text>
          </View>
        </Pressable>
      ) : (
        <View className="gap-3 rounded-3xl bg-night p-5" style={shadow.card}>
          <Text className="font-body-bold text-[11px] uppercase tracking-[1.5px]" style={{ color: "#8E96AE" }}>
            Retrospectiva {r.ano}
          </Text>
          <Text className="font-body-bold text-[26px] leading-[30px] text-paper" style={{ letterSpacing: -0.8 }}>
            Seu ano em cor{"\n"}
            <Text style={{ color: colors.yellow }}>está pronto.</Text>
          </Text>
          <Text className="font-body text-[14px] leading-[20px]" style={{ color: "#C8CCDC" }}>
            {r.lugares} {r.lugares === 1 ? "lugar irisado" : "lugares irisados"}
            {r.cidade ? ` em ${r.cidade}` : ""}. Vira um story pra mostrar por onde você passou.
          </Text>
          <Pressable
            onPress={abrir}
            className="h-11 flex-row items-center justify-center gap-2 self-start rounded-full bg-paper px-5 active:opacity-80"
            accessibilityRole="button"
          >
            <Sparkles color={colors.night} size={16} />
            <Text className="font-body-bold text-[14px] text-night">Ver minha retrospectiva</Text>
          </Pressable>
        </View>
      )}
      <CompartilharSheet c={c} onClose={() => setC(null)} />
    </>
  );
}
