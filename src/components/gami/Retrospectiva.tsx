import { Sparkles } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import Animated, {
  Easing,
  type SharedValue,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Defs, G, LinearGradient, Mask, Path, Rect, Stop, Text as SvgText } from "react-native-svg";

import { Counter } from "@/components/gami/Anim";
import { CompartilharSheet, podeCompartilhar, type Compartilhavel } from "@/components/gami/Compartilhar";
import { useRetrospectiva } from "@/hooks/useGamification";
import { useBustoResolvido } from "@/hooks/useIrisePersonagens";
import { useProfile } from "@/hooks/useProfile";
import { colors, fonts, mark, shadow } from "@/theme/tokens";

// Entrada da retrospectiva "Meu ano em cor" (03/12/2026, pedido do Leandro). Aparece em dezembro e
// janeiro (anoDaRetrospectiva), só para quem avaliou algum lugar no ano e só em build que sabe gerar a
// imagem do story (podeCompartilhar): em build antiga o cartão some calado.
//
// Cartão do Início refeito em 03/12/2026 (opção A do protótipo docs/prototipo-retro, escolha dele):
// vidro claro em vez do bloco escuro, mapinha à direita com o caminho arco-íris se traçando ao montar
// e o irise da pessoa no fim dele, número contando, "cor." em arco-íris. O mapa é desenho, não os
// lugares reais (mesma regra do cartão do story).

const ANIL = "#3340B8";
const MW = 180;
const MH = 150;
// caminho do mapinha (desenho, à direita do cartão)
const ROTA = "M14 118 C 40 112, 54 118, 70 96 C 84 76, 96 66, 114 70 C 132 74, 136 112, 156 118 C 164 120, 170 112, 176 100";
const ROTA_LEN = 236; // comprimento aproximado; só precisa ser ≥ o real para o dasharray esconder tudo
const RUAS = [
  "M0 30 H180", "M0 62 H180", "M0 94 H180", "M0 126 H180",
  "M24 0 V150", "M58 0 V150", "M92 0 V150", "M126 0 V150", "M160 0 V150",
  "M10 10 L60 60", "M100 20 L150 70", "M70 100 L120 150",
];
const PONTOS: [number, number, string][] = [
  [14, 118, colors.coral],
  [114, 70, colors.turquoise],
  [176, 100, "#59A7FF"],
];
const APath = Animated.createAnimatedComponent(Path);
const ACircle = Animated.createAnimatedComponent(Circle);

function Mapinha() {
  const reduce = useReducedMotion();
  const k = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (reduce) return;
    k.set(withDelay(300, withTiming(1, { duration: 1400, easing: Easing.out(Easing.cubic) })));
  }, [k, reduce]);
  const traco = useAnimatedProps(() => ({ strokeDashoffset: ROTA_LEN * (1 - k.get()) }));
  return (
    <Svg width={MW} height={MH} style={{ position: "absolute", right: 0, top: 0 }}>
      <Defs>
        <LinearGradient id="rhRota" x1="0" y1="0" x2="1" y2="0">
          {mark.ring.map((c, i) => (
            <Stop key={c} offset={i / (mark.ring.length - 1)} stopColor={c} />
          ))}
        </LinearGradient>
        <LinearGradient id="rhFade" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#fff" stopOpacity={0} />
          <Stop offset="0.45" stopColor="#fff" stopOpacity={1} />
        </LinearGradient>
        <Mask id="rhMask">
          <Rect x={0} y={0} width={MW} height={MH} fill="url(#rhFade)" />
        </Mask>
      </Defs>
      <G mask="url(#rhMask)">
        <Rect x={100} y={8} width={44} height={30} rx={8} fill="#DDEFE3" />
        <Rect x={30} y={104} width={36} height={26} rx={8} fill="#DDEFE3" />
        {RUAS.map((d, i) => (
          <Path key={i} d={d} stroke="#D9DEE8" strokeWidth={i < 9 ? 2 : 1.2} fill="none" />
        ))}
      </G>
      <APath d={ROTA} stroke="url(#rhRota)" strokeWidth={7} strokeLinecap="round" fill="none" opacity={0.25} strokeDasharray={[ROTA_LEN, ROTA_LEN]} animatedProps={traco} />
      <APath d={ROTA} stroke="url(#rhRota)" strokeWidth={3} strokeLinecap="round" fill="none" strokeDasharray={[ROTA_LEN, ROTA_LEN]} animatedProps={traco} />
      {PONTOS.map(([x, y, c], i) => (
        <Ponto key={i} k={k} limiar={0.1 + i * 0.4} cx={x} cy={y} fill={c} />
      ))}
    </Svg>
  );
}

function Ponto({ k, limiar, cx, cy, fill }: { k: SharedValue<number>; limiar: number; cx: number; cy: number; fill: string }) {
  const ap = useAnimatedProps(() => {
    const p = Math.min(1, Math.max(0, (k.get() - limiar) / 0.25));
    return { r: 5 * (0.3 + 0.7 * p), opacity: p };
  });
  return <ACircle cx={cx} cy={cy} fill={fill} stroke="#fff" strokeWidth={2} animatedProps={ap} />;
}

function Irise() {
  const { data: profile } = useProfile();
  const busto = useBustoResolvido(2, profile?.irise_personagem ?? 12);
  const reduce = useReducedMotion();
  const k = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (reduce) return;
    k.set(withDelay(1500, withTiming(1, { duration: 600, easing: Easing.out(Easing.back(1.6)) })));
  }, [k, reduce]);
  const st = useAnimatedStyle(() => ({ opacity: Math.min(1, k.get() * 2), transform: [{ scale: 0.5 + 0.5 * k.get() }] }));
  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          right: 10,
          bottom: 12,
          width: 58,
          height: 58,
          borderRadius: 29,
          borderWidth: 3,
          borderColor: "#fff",
          overflow: "hidden",
          backgroundColor: "#FBE3E6",
        },
        st,
      ]}
    >
      <Image source={busto.source} onError={busto.onError} style={{ width: 58, height: 58 * (460 / 300), marginTop: 1 }} resizeMode="cover" />
    </Animated.View>
  );
}

function TituloCor() {
  return (
    <Svg width={200} height={70}>
      <Defs>
        <LinearGradient id="rhCor" x1="0" y1="0" x2="1" y2="0">
          {mark.ring.map((c, i) => (
            <Stop key={c} offset={i / (mark.ring.length - 1)} stopColor={c} />
          ))}
        </LinearGradient>
      </Defs>
      <SvgText x={0} y={26} fontSize={28} fontFamily={fonts.bodyBold} letterSpacing={-1} fill={colors.ink}>
        Seu ano
      </SvgText>
      <SvgText x={0} y={60} fontSize={28} fontFamily={fonts.bodyBold} letterSpacing={-1} fill={colors.ink}>
        em <SvgText fill="url(#rhCor)">cor.</SvgText>
      </SvgText>
    </Svg>
  );
}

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
        <Pressable
          onPress={abrir}
          className="overflow-hidden rounded-3xl bg-surface active:opacity-90"
          style={[shadow.card, { minHeight: 196 }]}
          accessibilityRole="button"
        >
          <Mapinha />
          <Irise />
          <View className="p-4" style={{ width: "100%", paddingRight: MW - 20 }}>
            <Text className="font-body-bold text-[10px] uppercase tracking-[2px]" style={{ color: ANIL }}>
              Retrospectiva {r.ano}
            </Text>
            <View style={{ marginTop: 4 }}>
              <TituloCor />
            </View>
            <View style={{ flexDirection: "row", alignItems: "baseline", gap: 6, marginTop: 2 }}>
              <Counter
                value={r.lugares}
                delay={500}
                duration={1400}
                className="font-display text-ink"
                style={{ fontSize: 44, lineHeight: 50, letterSpacing: -1 }}
              />
              <Text className="font-body-medium text-[13px] leading-[16px] text-muted" style={{ flexShrink: 1 }}>
                {r.lugares === 1 ? "lugar\nirisado" : "lugares\nirisados"}
              </Text>
            </View>
            <View
              className="mt-3 h-10 flex-row items-center justify-center gap-2 self-start rounded-full bg-night px-4"
            >
              <Sparkles color={colors.yellow} size={15} />
              <Text className="font-body-bold text-[13.5px] text-paper">Ver meu story</Text>
            </View>
          </View>
        </Pressable>
      )}
      <CompartilharSheet c={c} onClose={() => setC(null)} />
    </>
  );
}
