import { Image, Text, View } from "react-native";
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
  TSpan,
} from "react-native-svg";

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
const ROTA = "M38 392 C 70 388, 92 392, 112 360 C 130 330, 140 318, 160 322 C 182 326, 186 380, 206 392 C 222 400, 236 392, 252 372 C 262 360, 276 352, 292 348";

function Mapa() {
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
      <G mask="url(#rtMask)">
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
      </G>
      {/* caminho arco-íris */}
      <Path d={ROTA} stroke="url(#rtRota)" strokeWidth={9} strokeLinecap="round" fill="none" opacity={0.25} />
      <Path d={ROTA} stroke="url(#rtRota)" strokeWidth={3.2} strokeLinecap="round" fill="none" />
      {[
        [38, 392, colors.coral],
        [160, 322, colors.turquoise],
        [236, 390, "#59A7FF"],
      ].map(([x, y, c], i) => (
        <Circle key={i} cx={x as number} cy={y as number} r={6} fill={c as string} stroke="#fff" strokeWidth={2.4} />
      ))}
    </Svg>
  );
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
function Titulo() {
  return (
    <Svg width={300} height={104}>
      <Defs>
        <LinearGradient id="rtCor" x1="70" y1="0" x2="168" y2="0" gradientUnits="userSpaceOnUse">
          {RB.map((c, i) => (
            <Stop key={i} offset={i / (RB.length - 1)} stopColor={c} />
          ))}
        </LinearGradient>
      </Defs>
      <SvgText x={0} y={42} fontSize={47} fontFamily={fonts.bodyBold} letterSpacing={-2} fill={colors.ink}>
        Meu ano
      </SvgText>
      <SvgText x={0} y={92} fontSize={47} fontFamily={fonts.bodyBold} letterSpacing={-2} fill={colors.ink}>
        <TSpan>em </TSpan>
        <TSpan fill="url(#rtCor)">cor.</TSpan>
      </SvgText>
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

export function RetroCartao({ r, forma }: { r: Retrospectiva; forma: number }) {
  const { data: profile } = useProfile();
  const busto = useBustoResolvido(2, profile?.irise_personagem ?? 12);
  const lugar = r.cidade
    ? `${r.cidade}${r.uf ? `, ${r.uf}` : ""}${r.cidades > 1 ? ` e mais ${r.cidades - 1}` : ""}`
    : null;
  const meds = r.medalhas.filter((id) => getMedalha(id) && MEDALHA_IMG[id]).slice(0, 3);
  return (
    <View style={{ width: W, height: H, overflow: "hidden" }}>
      <Manchas />
      <Mapa />
      {/* topo: marca e o ano */}
      <View style={{ position: "absolute", top: 38, left: 26, right: 26, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <RadarMin size={17} />
          <Text className="font-wordmark uppercase text-ink" style={{ fontSize: 13, letterSpacing: 2.6 }}>
            Iris<Text style={{ color: colors.amber }}>a</Text>
          </Text>
        </View>
        <Text className="font-body-bold uppercase" style={{ fontSize: 9.5, letterSpacing: 2, color: ANIL }}>
          Retrospectiva {r.ano}
        </Text>
      </View>
      <View style={{ position: "absolute", top: 82, left: 24 }}>
        <Titulo />
      </View>
      {/* número do ano */}
      <View style={{ position: "absolute", top: 210, left: 26, right: 26 }}>
        {/* o número fica em Text próprio: aninhado num Text de lineHeight menor, o iOS corta o glifo em cima */}
        <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8 }}>
          <Text className="font-body-bold text-ink" style={{ fontSize: 60, lineHeight: 64, letterSpacing: -3 }}>
            {r.lugares}
          </Text>
          <Text className="font-body-bold text-ink" style={{ fontSize: 30, lineHeight: 36, letterSpacing: -1.2 }}>
            {r.lugares === 1 ? "lugar" : "lugares"}
          </Text>
        </View>
        <Text className="font-body-bold text-ink" style={{ fontSize: 40, lineHeight: 44, letterSpacing: -1.6, marginTop: -10 }}>
          {r.lugares === 1 ? "irisado" : "irisados"}
        </Text>
        {lugar && (
          <Text className="font-body-medium" style={{ fontSize: 13.5, color: ANIL, marginTop: 2 }}>
            {lugar}
          </Text>
        )}
      </View>
      {/* o irise no fim do caminho */}
      <View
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
      </View>
      {/* a frase */}
      <View style={{ position: "absolute", top: 440, left: 26, right: 22 }}>
        <Text className="font-body-bold text-ink" style={{ fontSize: 19.5, lineHeight: 24, letterSpacing: -0.6 }}>
          {fraseDaRetro(r)}
        </Text>
      </View>
      {meds.length > 0 && (
        <View style={{ position: "absolute", top: 494, left: 26, right: 26 }}>
          <View style={{ height: 1, backgroundColor: "rgba(51,64,184,0.18)" }} />
          <Text className="font-body-medium" style={{ fontSize: 12.5, color: ANIL, marginTop: 10 }}>
            Minhas conquistas
          </Text>
          <View style={{ flexDirection: "row", justifyContent: meds.length === 3 ? "space-between" : "flex-start", gap: 18, marginTop: 6 }}>
            {meds.map((id) => (
              <View key={id} style={{ alignItems: "center", width: 92 }}>
                <Image source={MEDALHA_IMG[id]} style={{ width: 58, height: 58 }} resizeMode="contain" />
                <Text className="font-body-bold text-ink text-center" numberOfLines={1} style={{ fontSize: 12, marginTop: 2, letterSpacing: -0.3 }}>
                  {nomeDa(getMedalha(id)!, forma)}
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}
