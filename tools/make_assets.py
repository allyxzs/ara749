#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif (880x500): pista de atletismo
com 4 raias, corredores-suíte avançando e cronômetro de placar contando
até o makespan da demo (633s = 10:33)."""
from PIL import Image, ImageDraw, ImageFont
import os

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
W, H = 880, 500
# raias da demo: (carga, [(nome, duração, cor), ...])
RAIAS = [
    (628, [("e2e-checkout", 430, (242, 193, 78)), ("migracoes-banco", 157, (125, 216, 125)), ("unidade-formatacao", 41, (78, 242, 216))]),
    (627, [("integracao-pagamentos", 355, (78, 168, 242)), ("e2e-login", 188, (242, 125, 157)), ("acessibilidade", 84, (242, 153, 78))]),
    (609, [("api-relatorios", 301, (195, 157, 242)), ("api-contratos", 212, (168, 242, 78)), ("unidade-regras", 96, (157, 184, 242))]),
    (633, [("integracao-estoque", 264, (242, 225, 78)), ("carga-fumaca", 240, (242, 78, 78)), ("snapshot-ui", 129, (78, 125, 242))]),
]
MAKESPAN = 633
L, R = 96, 796


def fonte(tam, negrito=False):
    nomes = ["/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf" if negrito
             else "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
             "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"]
    for n in nomes:
        if os.path.exists(n):
            return ImageFont.truetype(n, tam)
    return ImageFont.load_default()


def cena(frac=1.0):
    img = Image.new("RGB", (W, H), (94, 42, 28))
    d = ImageDraw.Draw(img)
    d.text((28, 34), "ARA 749 · Paralelizador de Testes", font=fonte(27, True),
           fill=(255, 247, 236), anchor="lm")
    d.text((28, 66), "12 suítes · 4 raias · LPT por duração histórica",
           font=fonte(15), fill=(243, 205, 187), anchor="lm")
    # cronômetro de placar
    seg = round(MAKESPAN * frac)
    d.rounded_rectangle([688, 14, 852, 84], radius=8, fill=(28, 28, 34),
                        outline=(58, 58, 68), width=4)
    d.text((770, 44), f"{seg // 60}:{seg % 60:02d}", font=fonte(34, True),
           fill=(255, 176, 0), anchor="mm")
    d.text((770, 72), "MAKESPAN", font=fonte(10, True), fill=(154, 154, 168), anchor="mm")
    topo, alt = 104, 78
    for i, (carga, trechos) in enumerate(RAIAS):
        y = topo + i * alt
        d.rectangle([0, y, W, y + alt], fill=(150, 66, 44) if i % 2 else (143, 59, 38))
        d.line([0, y, W, y], fill=(255, 247, 236), width=3)
        d.text((44, y + alt // 2), str(i + 1), font=fonte(34, True),
               fill=(255, 247, 236), anchor="mm")
        # bloco de largada
        d.polygon([(L - 14, y + 26), (L - 2, y + alt // 2), (L - 14, y + alt - 26)],
                  fill=(216, 216, 224))
        cursor = 0
        for nome, dur, cor in trechos:
            x0 = L + (cursor / MAKESPAN) * (R - L)
            x1 = L + ((cursor + dur) / MAKESPAN) * (R - L)
            # trecho "corrido" até o instante frac; resto fica apagado
            feito = max(L, min(x1, L + frac * (R - L)))
            if feito > x0 + 8:
                d.rounded_rectangle([x0, y + 16, feito, y + alt - 16],
                                    radius=min(22, (feito - x0 - 4) / 2), fill=cor)
                if x1 - x0 > 118:
                    d.text((x0 + 12, y + alt // 2), f"{nome} {dur}s",
                           font=fonte(12, True), fill=(38, 34, 28), anchor="lm")
            cursor += dur
        d.text((W - 10, y + alt // 2), f"{carga}s", font=fonte(16, True),
               fill=(255, 247, 236), anchor="rm")
    y_fim = topo + 4 * alt
    d.line([0, y_fim, W, y_fim], fill=(255, 247, 236), width=3)
    # linha de chegada quadriculada
    lado = 13
    for k in range((y_fim - topo) // lado + 1):
        for c in range(2):
            cor = (28, 28, 34) if (k + c) % 2 else (255, 247, 236)
            d.rectangle([R - 2 + c * lado, topo + k * lado,
                         R - 2 + (c + 1) * lado, topo + (k + 1) * lado], fill=cor)
    d.text((28, H - 26), "sequencial 2497s → makespan 633s · speedup 3,94x · eficiência 99%",
           font=fonte(16, True), fill=(255, 247, 236), anchor="lm")
    return img


def main():
    os.makedirs(os.path.join(RAIZ, "assets"), exist_ok=True)
    cena(1.0).save(os.path.join(RAIZ, "assets", "print.png"))
    quadros = [cena(f / 14) for f in range(15)] + [cena(1.0)] * 4
    quadros[0].save(os.path.join(RAIZ, "assets", "demo.gif"), save_all=True,
                    append_images=quadros[1:], duration=110, loop=0)
    print("assets/print.png e assets/demo.gif gerados")


if __name__ == "__main__":
    main()
