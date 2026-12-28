#!/usr/bin/env python3
# Collecte des flux de la veille (lancée chaque jour par GitHub Actions).
"""Collecte les articles des flux RSS/Atom listés dans config.json.

Pour chaque thème : on lit les flux, on garde les articles dont le titre ou le
résumé contient un mot-clé du thème, et on les AJOUTE à la liste déjà
enregistrée (veille/data/<thème>.json). Rien n'est supprimé, sauf au-delà
du nombre maximum d'articles conservés.
Seuls le titre, la source, la date et le lien sont enregistrés.
"""
import json
import re
import sys
import unicodedata
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

RACINE = Path(__file__).resolve().parent
UA = "Mozilla/5.0 (compatible; veille-portfolio/1.0; +https://hearts47.github.io)"


def normaliser(texte):
    texte = unicodedata.normalize("NFD", texte or "")
    texte = "".join(c for c in texte if unicodedata.category(c) != "Mn")
    return texte.lower()


def motif_mot_cle(mot):
    mot = re.escape(normaliser(mot))
    # mots courts : mot entier ; mots longs : on accepte les pluriels et dérivés
    fin = r"(?!\w)" if len(mot) <= 5 else r"\w*"
    return r"(?<!\w)" + mot + fin


def parse_date(texte):
    if not texte:
        return None
    texte = texte.strip()
    try:
        d = parsedate_to_datetime(texte)
    except (TypeError, ValueError):
        try:
            d = datetime.fromisoformat(texte.replace("Z", "+00:00"))
        except ValueError:
            return None
    if d.tzinfo is None:
        d = d.replace(tzinfo=timezone.utc)
    return d.astimezone(timezone.utc)


def local(tag):
    return tag.rsplit("}", 1)[-1]


def lire_flux(url):
    requete = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/rss+xml, application/atom+xml, application/xml, text/xml, */*"})
    with urllib.request.urlopen(requete, timeout=25) as r:
        contenu = r.read()
    racine = ET.fromstring(contenu)
    articles = []
    for el in racine.iter():
        nom = local(el.tag)
        if nom not in ("item", "entry"):
            continue
        titre = lien = date = resume = ""
        for enfant in el:
            n = local(enfant.tag)
            if n == "title":
                titre = (enfant.text or "").strip()
            elif n == "link":
                if enfant.get("href"):
                    if enfant.get("rel", "alternate") == "alternate" or not lien:
                        lien = enfant.get("href").strip()
                elif enfant.text and not lien:
                    lien = enfant.text.strip()
            elif n in ("pubDate", "published", "updated", "date") and not date:
                date = enfant.text
            elif n in ("description", "summary", "encoded", "content") and not resume:
                resume = re.sub(r"<[^>]+>", " ", enfant.text or "")
        if titre and lien.startswith(("http://", "https://")):
            articles.append({"titre": re.sub(r"\s+", " ", titre), "lien": lien, "date": parse_date(date), "resume": resume})
    return articles


def compiler(mots):
    return [re.compile(motif_mot_cle(m)) for m in mots]


def classer(texte, theme):
    """Renvoie la liste des catégories de l'article, ou None s'il ne concerne pas le thème."""
    if theme["exiger"] and not any(m.search(texte) for m in theme["_exiger"]):
        return None
    cats, retenu = [], False
    for c in theme["categories"]:
        if any(m.search(texte) for m in c["_motifs"]):
            cats.append(c["nom"])
            retenu = retenu or c["filtre"]
    return cats if retenu else None


def main():
    args = sys.argv[1:]
    config = json.loads((Path(args[0]) if args else RACINE / "config.json").read_text(encoding="utf-8"))
    dossier = Path(args[1]) if len(args) > 1 else RACINE / "data"
    maximum = config.get("max_articles", 150)
    dossier.mkdir(exist_ok=True)
    code_sortie = 0
    for cle, theme in config["themes"].items():
        chemin = dossier / f"{cle}.json"
        ancien = {"articles": [], "sources": {}}
        if chemin.exists():
            try:
                ancien = json.loads(chemin.read_text(encoding="utf-8"))
            except json.JSONDecodeError:
                pass
        connus = {a["lien"]: a for a in ancien.get("articles", [])}
        theme.setdefault("exiger", [])
        theme["_exiger"] = compiler(theme["exiger"])
        for c in theme["categories"]:
            c["_motifs"] = compiler(c["mots_cles"])
        sources = {}
        nouveaux = 0
        for flux in theme["flux"]:
            try:
                articles = lire_flux(flux["url"])
                sources[flux["nom"]] = {"ok": True, "lus": len(articles)}
            except Exception as erreur:  # un flux en panne ne doit pas bloquer les autres
                sources[flux["nom"]] = {"ok": False, "erreur": type(erreur).__name__}
                print(f"[{cle}] flux en erreur : {flux['nom']} ({erreur})", file=sys.stderr)
                continue
            for a in articles:
                texte = normaliser(a["titre"] if config.get("portee") == "titre" else a["titre"] + " " + a["resume"])
                if a["lien"] in connus:
                    continue
                cats = classer(texte, theme)
                if cats is None:
                    continue
                date = (a["date"] or datetime.now(timezone.utc)).strftime("%Y-%m-%d")
                connus[a["lien"]] = {"titre": a["titre"], "source": flux["nom"], "date": date, "lien": a["lien"], "categories": cats}
                nouveaux += 1
        liste = sorted(connus.values(), key=lambda a: a["date"], reverse=True)[:maximum]
        resultat = {"theme": theme["titre"], "categories": [c["nom"] for c in theme["categories"]], "mis_a_jour": ancien.get("mis_a_jour"), "derniere_verif": datetime.now(timezone.utc).strftime("%Y-%m-%d"), "sources": sources, "articles": liste}
        if nouveaux or ancien.get("sources") != sources or not chemin.exists():
            resultat["mis_a_jour"] = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        chemin.write_text(json.dumps(resultat, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        print(f"[{cle}] {nouveaux} nouveaux articles, {len(liste)} au total")
    return code_sortie


if __name__ == "__main__":
    sys.exit(main())
