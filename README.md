# WT Projekat (Spirale 2–4)

## Uloge (nije unificirano)
Postoje DVA različita načina rada, zavisno od dugmadi:

**A) Analiza uloga (Spirala 2 pravilo)**
- Linija mora biti zasebna i sadržavati samo velika slova i razmake.
- Linija “ULOGA: tekst” se ne tretira kao uloga.

**B) Promjena lika (backend)**
- Radi nad stvarnim tekstom u linijama, pa “LIK: tekst” jeste validan sadržaj linije.
- Zamjena imena je case‑sensitive i mijenja cijelu riječ u tekstu.

## Dugmad i pravila prepoznavanja
- Uloge / Pogrešna uloga / Broj linija / Scenarij uloge / Grupiši uloge:
	- koriste strogo S2 pravilo (ULOGA kao zasebna linija).
- Zaključaj lik / Promijeni lik:
	- radi nad tekstom u linijama (npr. “LIK: tekst” je validan sadržaj linije),
		te zamjena imena se radi svuda u tekstu (case‑sensitive).

## Punjenje baze
- Reset baze: pokreni reset skriptu.
- Seed baze: pokreni seed skriptu dok je server pokrenut (seed koristi API zahtjeve).