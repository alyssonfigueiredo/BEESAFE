import { useEffect } from "react";
import { Image, Text, View, type ImageSourcePropType } from "react-native";
import Animated, {
  Easing,
  type SharedValue,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Svg, {
  Circle,
  Defs,
  G,
  LinearGradient,
  Mask,
  Path,
  RadialGradient,
  Rect,
  Stop,
  Text as SvgText,
} from "react-native-svg";

import { Counter } from "@/components/gami/Anim";
import { RadarMin } from "@/components/gami/Compartilhar";
import { useBustoResolvido } from "@/hooks/useIrisePersonagens";
import type { Retrospectiva } from "@/hooks/useGamification";
import { useProfile } from "@/hooks/useProfile";
import { MEDALHA_IMG } from "@/lib/medalImagens";
import { getMedalha, nomeDa } from "@/lib/medals";
import { colors, fonts } from "@/theme/tokens";

// Story "Meu ano em cor" (03/12/2026, modelo aprovado pelo Leandro). Tamanho lógico 360 × 640; a
// captura sai em 1080 × 1920 pelo CompartilharSheet. Regras de sempre do cartão de story: nunca nome
// de lugar, nunca o apelido. O mapa e o caminho são desenho, não os lugares de verdade (mostrar onde a
// pessoa esteve num story público seria expor a rotina dela).
//
// Prévia animada (03/12/2026, pedido do Leandro, opção A do protótipo docs/prototipo-retro): com um
// `relogio` (ms), o cartão se monta em ~10 s — marca, título palavra a palavra, número contando, mapa
// e caminho se traçando com os pontos piscando, o irise pousando, a frase, as conquistas caindo e um
// brilho correndo no caminho em loop. Quem compartilha captura o estado final (o CompartilharSheet
// pula o relógio para RETRO_TOTAL antes de capturar). Sem relógio, ou com "reduzir movimento", o
// cartão aparece pronto.

const W = 360;
const H = 640;
const FUNDO = "#FAF3F2";
const ANIL = "#3340B8";
const RB = [colors.coral, colors.orange, colors.yellow, colors.turquoise, "#59A7FF", colors.lilac];

// Ruas do mapa: sorteio fixo (mesmo desenho sempre), linhas quase retas com uma curvinha.
function ruas() {
  let s = 7;
  const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const d: string[] = [];
  for (let i = 0; i < 11; i++) {
    const y = 250 + i * 22 + r() * 10;
    d.push(`M-10 ${y.toFixed(0)} Q ${(120 + r() * 120).toFixed(0)} ${(y + (r() - 0.5) * 40).toFixed(0)} 370 ${(y + (r() - 0.5) * 50).toFixed(0)}`);
  }
  for (let i = 0; i < 12; i++) {
    const x = -10 + i * 33 + r() * 14;
    d.push(`M${x.toFixed(0)} 230 Q ${(x + (r() - 0.5) * 60).toFixed(0)} 340 ${(x + (r() - 0.5) * 70).toFixed(0)} 470`);
  }
  return d;
}
const RUAS = ruas();
/** Duração da montagem na prévia (ms). Depois disso só o brilho do caminho continua. */
export const RETRO_TOTAL = 9600;
// Momentos da sequência (ms), os do protótipo com K = 1,9 (ficou lento o bastante para ler).
const T = {
  topo: 0,
  titulo: 400,
  tituloPasso: 320,
  numeros: 2280,
  ruas: 3420,
  rota: 3610,
  rotaDur: 2600,
  pontos: 3800,
  pontosPasso: 980,
  irise: 6175,
  frase: 7030,
  conquistas: 7600,
  medalhas: 7980,
  medalhasPasso: 260,
  brilho: 8740,
};
const ROTA = "M38 392 C 70 388, 92 392, 112 360 C 130 330, 140 318, 160 322 C 182 326, 186 380, 206 392 C 222 400, 236 392, 252 372 C 262 360, 276 352, 292 348";

/** Comprimento da rota (cúbicas amostradas), para o traço se desenhar por dasharray. */
function comprimento(d: string): number {
  const n = d.match(/-?\d+(?:\.\d+)?/g)!.map(Number);
  let [x, y] = [n[0], n[1]];
  let L = 0;
  for (let i = 2; i + 5 < n.length; i += 6) {
    const [x1, y1, x2, y2, x3, y3] = n.slice(i, i + 6);
    let px = x, py = y;
    for (let k = 1; k <= 24; k++) {
      const t = k / 24, u = 1 - t;
      const cx = u * u * u * x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3;
      const cy = u * u * u * y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3;
      L += Math.hypot(cx - px, cy - py);
      px = cx; py = cy;
    }
    x = x3; y = y3;
  }
  return L;
}
const ROTA_LEN = comprimento(ROTA);
const APath = Animated.createAnimatedComponent(Path);
const ACircle = Animated.createAnimatedComponent(Circle);
const AG = Animated.createAnimatedComponent(G);
const AText = Animated.createAnimatedComponent(SvgText);

/** 0 → 1 entre `a` e `a + dur`, com saída cúbica. (worklet) */
function k(t: number, a: number, dur: number): number {
  "worklet";
  const p = Math.min(1, Math.max(0, (t - a) / dur));
  return 1 - Math.pow(1 - p, 3);
}

/** Entra subindo e aparecendo no momento `a` do relógio. */
function Sobe({
  rel,
  a,
  dur = 700,
  dist = 14,
  style,
  children,
}: {
  rel: SharedValue<number>;
  a: number;
  dur?: number;
  dist?: number;
  style?: object;
  children: React.ReactNode;
}) {
  const st = useAnimatedStyle(() => {
    const p = k(rel.get(), a, dur);
    return { opacity: p, transform: [{ translateY: (1 - p) * dist }] };
  });
  return <Animated.View style={[style, st]}>{children}</Animated.View>;
}

/** Aparece crescendo com um pulinho (pontos do caminho, o irise). */
function Pousa({
  rel,
  a,
  dur = 520,
  style,
  children,
}: {
  rel: SharedValue<number>;
  a: number;
  dur?: number;
  style?: object;
  children: React.ReactNode;
}) {
  const st = useAnimatedStyle(() => {
    const p = Math.min(1, Math.max(0, (rel.get() - a) / dur));
    // sobe até 1,15 aos 70 % e assenta em 1
    const s = p < 0.7 ? 0.4 + 0.75 * (1 - Math.pow(1 - p / 0.7, 3)) : 1.15 - 0.15 * ((p - 0.7) / 0.3);
    return { opacity: Math.min(1, p * 3), transform: [{ scale: s }] };
  });
  return <Animated.View style={[style, st]}>{children}</Animated.View>;
}

function Mapa({ rel }: { rel: SharedValue<number> }) {
  const ruas = useAnimatedProps(() => ({ opacity: k(rel.get(), T.ruas, 900) }));
  const traco = useAnimatedProps(() => ({
    strokeDashoffset: ROTA_LEN * (1 - k(rel.get(), T.rota, T.rotaDur)),
  }));
  const brilho = useAnimatedProps(() => {
    const t = rel.get();
    if (t < T.brilho) return { opacity: 0, strokeDashoffset: 0 };
    const p = ((t - T.brilho) % 7000) / 7000;
    return { opacity: 0.75, strokeDashoffset: ROTA_LEN * 0.14 + ROTA_LEN - p * (ROTA_LEN * 2.14) };
  });
  return (
    <Svg width={W} height={H} style={{ position: "absolute", top: 0, left: 0 }}>
      <Defs>
        <LinearGradient id="rtRota" x1="38" y1="0" x2="292" y2="0" gradientUnits="userSpaceOnUse">
          {RB.map((c, i) => (
            <Stop key={i} offset={i / (RB.length - 1)} stopColor={c} />
          ))}
        </LinearGradient>
        {/* o mapa some aos poucos em cima e embaixo, sem borda reta sobre as manchas */}
        <LinearGradient id="rtFade" x1="0" y1="225" x2="0" y2="480" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#fff" stopOpacity={0} />
          <Stop offset="0.25" stopColor="#fff" stopOpacity={1} />
          <Stop offset="0.75" stopColor="#fff" stopOpacity={1} />
          <Stop offset="1" stopColor="#fff" stopOpacity={0} />
        </LinearGradient>
        <Mask id="rtMask" x="0" y="0" width={W} height={H} maskUnits="userSpaceOnUse">
          <Rect x={0} y={0} width={W} height={H} fill="url(#rtFade)" />
        </Mask>
      </Defs>
      <AG mask="url(#rtMask)" animatedProps={ruas}>
      {/* parques e rio */}
      <Rect x={270} y={232} width={46} height={40} rx={14} fill="#CFEBCB" opacity={0.6} />
      <Rect x={60} y={300} width={34} height={26} rx={9} fill="#CFEBCB" opacity={0.55} />
      <Rect x={180} y={334} width={30} height={22} rx={8} fill="#CFEBCB" opacity={0.55} />
      <Rect x={70} y={420} width={44} height={30} rx={10} fill="#CFEBCB" opacity={0.5} />
      <Path d="M210 470 C 250 430, 300 440, 330 400 S 370 350, 380 340" stroke="#CFE4F2" strokeWidth={9} fill="none" opacity={0.8} />
      {RUAS.map((d, i) => (
        <Path key={i} d={d} stroke="#FFFFFF" strokeWidth={i % 4 === 0 ? 3.2 : 1.8} fill="none" opacity={0.95} />
      ))}
      {RUAS.map((d, i) => (
        <Path key={`c${i}`} d={d} stroke="#EADDE2" strokeWidth={0.6} fill="none" opacity={0.9} />
      ))}
      </AG>
      {/* caminho arco-íris: se desenha por dasharray; o brilho é uma cópia branca curta que corre */}
      <APath d={ROTA} stroke="url(#rtRota)" strokeWidth={9} strokeLinecap="round" fill="none" opacity={0.25} strokeDasharray={[ROTA_LEN, ROTA_LEN]} animatedProps={traco} />
      <APath d={ROTA} stroke="url(#rtRota)" strokeWidth={3.2} strokeLinecap="round" fill="none" strokeDasharray={[ROTA_LEN, ROTA_LEN]} animatedProps={traco} />
      <APath d={ROTA} stroke="#fff" strokeWidth={3.2} strokeLinecap="round" fill="none" strokeDasharray={[ROTA_LEN * 0.14, ROTA_LEN * 2]} animatedProps={brilho} />
      {PONTOS.map(([x, y, c], i) => (
        <Ponto key={i} rel={rel} a={T.pontos + i * T.pontosPasso} cx={x} cy={y} fill={c} />
      ))}
    </Svg>
  );
}

const PONTOS: [number, number, string][] = [
  [38, 392, colors.coral],
  [160, 322, colors.turquoise],
  [236, 390, "#59A7FF"],
];

function Ponto({ rel, a, cx, cy, fill }: { rel: SharedValue<number>; a: number; cx: number; cy: number; fill: string }) {
  const ap = useAnimatedProps(() => {
    const p = Math.min(1, Math.max(0, (rel.get() - a) / 520));
    const r = p < 0.7 ? 6 * (0.3 + 0.9 * (1 - Math.pow(1 - p / 0.7, 3))) : 6 * (1.2 - 0.2 * ((p - 0.7) / 0.3));
    return { r, opacity: Math.min(1, p * 3) };
  });
  return <ACircle cx={cx} cy={cy} fill={fill} stroke="#fff" strokeWidth={2.4} animatedProps={ap} />;
}

function Manchas() {
  const m: [string, number, number, number][] = [
    [colors.coral, 0, 0, 0.18],
    [colors.lilac, W, 150, 0.3],
    ["#FF9BD1", W * 0.65, 120, 0.22],
    [colors.yellow, 0, H, 0.22],
    [colors.lilac, W, H, 0.22],
  ];
  return (
    <Svg width={W} height={H} style={{ position: "absolute", top: 0, left: 0 }}>
      <Defs>
        {m.map(([c, , , o], i) => (
          <RadialGradient key={i} id={`rtm${i}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={c} stopOpacity={o} />
            <Stop offset="1" stopColor={c} stopOpacity={0} />
          </RadialGradient>
        ))}
      </Defs>
      <Rect width={W} height={H} fill={FUNDO} />
      {m.map(([, x, y], i) => (
        <Rect key={i} x={x - 220} y={y - 220} width={440} height={440} fill={`url(#rtm${i})`} />
      ))}
    </Svg>
  );
}

/** "Meu ano / em cor." com "cor." no arco-íris (degradê em texto só existe em SVG). */
function Titulo({ rel }: { rel: SharedValue<number> }) {
  // Quatro palavras, uma a cada 320 ms; "cor." por último, já em arco-íris.
  const w = (i: number) =>
    // eslint-disable-next-line react-hooks/rules-of-hooks
    useAnimatedProps(() => {
      const p = k(rel.get(), T.titulo + i * T.tituloPasso, 900);
      return { opacity: p, y: (i < 2 ? 42 : 92) + (1 - p) * 22 };
    });
  const [p0, p1, p2, p3] = [w(0), w(1), w(2), w(3)];
  return (
    <Svg width={300} height={104}>
      <Defs>
        <LinearGradient id="rtCor" x1="70" y1="0" x2="168" y2="0" gradientUnits="userSpaceOnUse">
          {RB.map((c, i) => (
            <Stop key={i} offset={i / (RB.length - 1)} stopColor={c} />
          ))}
        </LinearGradient>
      </Defs>
      <AText x={0} fontSize={47} fontFamily={fonts.bodyBold} letterSpacing={-2} fill={colors.ink} animatedProps={p0}>
        Meu
      </AText>
      <AText x={102} fontSize={47} fontFamily={fonts.bodyBold} letterSpacing={-2} fill={colors.ink} animatedProps={p1}>
        ano
      </AText>
      <AText x={0} fontSize={47} fontFamily={fonts.bodyBold} letterSpacing={-2} fill={colors.ink} animatedProps={p2}>
        em
      </AText>
      <AText x={70} fontSize={47} fontFamily={fonts.bodyBold} letterSpacing={-2} fill="url(#rtCor)" animatedProps={p3}>
        cor.
      </AText>
    </Svg>
  );
}

/** A frase do meio: o que a avaliação da pessoa fez pelos outros (a mais forte que tiver número). */
export function fraseDaRetro(r: Retrospectiva): string {
  if (r.ajudou > 0)
    return `${r.ajudou} ${r.ajudou === 1 ? "pessoa abriu" : "pessoas abriram"} a ficha\ndepois da minha avaliação.`;
  if (r.selos > 0)
    return `Minha avaliação deu o selo\na ${r.selos} ${r.selos === 1 ? "lugar" : "lugares"}.`;
  if (r.primeiras > 0)
    return `Dei a primeira cor\na ${r.primeiras} ${r.primeiras === 1 ? "lugar" : "lugares"}.`;
  return `Passei por ${r.bairros} ${r.bairros === 1 ? "bairro" : "bairros"}\ne deixei cor em cada um.`;
}

export function RetroCartao({
  r,
  forma,
  relogio,
}: {
  r: Retrospectiva;
  forma: number;
  /** Relógio da prévia (ms). Sem ele o cartão aparece pronto. */
  relogio?: SharedValue<number>;
}) {
  const { data: profile } = useProfile();
  const busto = useBustoResolvido(2, profile?.irise_personagem ?? 12);
  const reduce = useReducedMotion();
  const fixo = useSharedValue(RETRO_TOTAL);
  const rel = relogio && !reduce ? relogio : fixo;
  const animado = rel !== fixo;
  const lugar = r.cidade
    ? `${r.cidade}${r.uf ? `, ${r.uf}` : ""}${r.cidades > 1 ? ` e mais ${r.cidades - 1}` : ""}`
    : null;
  const meds = r.medalhas.filter((id) => getMedalha(id) && MEDALHA_IMG[id]).slice(0, 3);
  return (
    <View style={{ width: W, height: H, overflow: "hidden" }}>
      <Manchas />
      <Mapa rel={rel} />
      {/* topo: marca e o ano */}
      <Sobe rel={rel} a={T.topo} dur={500} style={{ position: "absolute", top: 38, left: 26, right: 26, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <RadarMin size={17} />
          <Text className="font-wordmark uppercase text-ink" style={{ fontSize: 13, letterSpacing: 2.6 }}>
            Iris<Text style={{ color: colors.amber }}>a</Text>
          </Text>
        </View>
        <Text className="font-body-bold uppercase" style={{ fontSize: 9.5, letterSpacing: 2, color: ANIL }}>
          Retrospectiva {r.ano}
        </Text>
      </Sobe>
      <View style={{ position: "absolute", top: 82, left: 24 }}>
        <Titulo rel={rel} />
      </View>
      {/* número do ano */}
      <Sobe rel={rel} a={T.numeros} style={{ position: "absolute", top: 210, left: 26, right: 26 }}>
        {/* Space Grotesk Bold precisa de entrelinha ≥ 1,3 × o corpo: com menos, o iOS corta o topo do
            glifo (o "200" saiu sem cabeça em 03/12). Sem alignItems baseline, que no RN não alinha de
            verdade: a palavra fica em flex-end com uma folga medida. */}
        <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 8 }}>
          {animado ? (
            <Counter
              value={r.lugares}
              delay={T.numeros + 100}
              duration={2200}
              className="font-body-bold text-ink"
              style={{ fontSize: 60, lineHeight: 78, letterSpacing: -3 }}
            />
          ) : (
            <Text className="font-body-bold text-ink" style={{ fontSize: 60, lineHeight: 78, letterSpacing: -3 }}>
              {r.lugares}
            </Text>
          )}
          <Text className="font-body-bold text-ink" style={{ fontSize: 30, lineHeight: 40, letterSpacing: -1.2, marginBottom: 8 }}>
            {r.lugares === 1 ? "lugar" : "lugares"}
          </Text>
        </View>
        <Text className="font-body-bold text-ink" style={{ fontSize: 40, lineHeight: 52, letterSpacing: -1.6, marginTop: -14 }}>
          {r.lugares === 1 ? "irisado" : "irisados"}
        </Text>
        {lugar && (
          <Text className="font-body-medium" style={{ fontSize: 13.5, color: ANIL, marginTop: 2 }}>
            {lugar}
          </Text>
        )}
      </Sobe>
      {/* o irise no fim do caminho */}
      <Pousa
        rel={rel}
        a={T.irise}
        dur={700}
        style={{
          position: "absolute",
          left: 268,
          top: 282,
          width: 76,
          height: 76,
          borderRadius: 38,
          borderWidth: 3.5,
          borderColor: "#fff",
          overflow: "hidden",
          backgroundColor: "#FBE3E6",
          boxShadow: "0 8px 22px rgba(20,24,41,0.18)",
        }}
      >
        <Image source={busto.source} onError={busto.onError} style={{ width: 76, height: 76 * (460 / 300), marginTop: 2 }} resizeMode="cover" />
      </Pousa>
      {/* a frase */}
      <Sobe rel={rel} a={T.frase} style={{ position: "absolute", top: 440, left: 26, right: 22 }}>
        <Text className="font-body-bold text-ink" style={{ fontSize: 19.5, lineHeight: 24, letterSpacing: -0.6 }}>
          {fraseDaRetro(r)}
        </Text>
      </Sobe>
      {meds.length > 0 && (
        <View style={{ position: "absolute", top: 494, left: 26, right: 26 }}>
          <Sobe rel={rel} a={T.conquistas} dur={500}>
            <View style={{ height: 1, backgroundColor: "rgba(51,64,184,0.18)" }} />
            <Text className="font-body-medium" style={{ fontSize: 12.5, color: ANIL, marginTop: 10 }}>
              Minhas conquistas
            </Text>
          </Sobe>
          <View style={{ flexDirection: "row", justifyContent: meds.length === 3 ? "space-between" : "flex-start", gap: 18, marginTop: 6 }}>
            {meds.map((id, i) => (
              <Sobe key={id} rel={rel} a={T.medalhas + i * T.medalhasPasso} dist={-18} style={{ alignItems: "center", width: 92 }}>
                <Image source={MEDALHA_IMG[id] as ImageSourcePropType} style={{ width: 58, height: 58 }} resizeMode="contain" />
                <Text className="font-body-bold text-ink text-center" numberOfLines={1} style={{ fontSize: 12, marginTop: 2, letterSpacing: -0.3 }}>
                  {nomeDa(getMedalha(id)!, forma)}
                </Text>
              </Sobe>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

/**
 * Relógio da prévia: anda de 0 a RETRO_TOTAL em tempo real e depois segue andando (o brilho do
 * caminho usa o resto). `pular()` leva ao fim na hora, para a captura sair com o cartão completo.
 */
export function useRelogioRetro(ativo: boolean) {
  const reduce = useReducedMotion();
  const rel = useSharedValue(0);
  useEffect(() => {
    if (!ativo) return;
    if (reduce) {
      rel.set(RETRO_TOTAL);
      return;
    }
    rel.set(0);
    // 10 min de relógio linear: sobra de folga para o brilho continuar enquanto a prévia está aberta.
    rel.set(withTiming(600000, { duration: 600000, easing: Easing.linear }));
  }, [ativo, reduce, rel]);
  const pular = () => {
    rel.set(Math.max(rel.get(), RETRO_TOTAL));
  };
  return { rel, pular };
}
