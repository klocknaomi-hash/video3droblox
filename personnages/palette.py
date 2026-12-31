"""La palette : les 24 personnages choisis par la chaîne. Prénom -> recette (voir creer.py)."""
CLAIR, ROSE, DORE, MAT, BRUN, FONCE = "#f3bd8d", "#eeb283", "#dc9a62", "#c98850", "#8f5530", "#6f3f22"
NOIR, CREME, BLANC = "#211c1f", "#f3e3c3", "#fbf8f1"


def p(peau, cheveux, cheveux_c, haut, c1, bas, cb, **k):
    return dict(peau=peau, cheveux=cheveux, cheveux_c=cheveux_c, haut=haut, c1=c1, bas=bas, cb=cb, **k)


PALETTE = {
    "naya": p(BRUN, "deux_chignons", NOIR, "ouvert", "#f0705a", "cargo", "#a884e0", ci="#fff2dc", bandes=[BLANC, BLANC], poches="biais", col_v=False, extra=dict(creoles=.14)),
    "soren": p(CLAIR, "vague", "#a04e22", "ouvert", "#2f4562", "jean", "#2c3a56", cm=CREME, ci=CREME, tex="jean", tex_m="toile", manche=.5, poches="poitrine", extra=dict(sac="#8a4b28", cote=-1, montre="#2a2a2e")),
    "imani": p(BRUN, "longues_tresses", NOIR, "salopette", "#8fdcb4", "jean", "#2f7f7c", c2="#2f7f7c", manche=.45, outils=True, taches_p=True, extra=dict(creoles=.1)),
    "jules": p(CLAIR, "boucles_souples", "#33241f", "ouvert", "#7a1f3d", "pantalon", "#b98f56", cm=CREME, ci=BLANC, tex="laine", bandes=[CREME, CREME], poches="biais", c_bas="#7a1f3d", bord="#7a1f3d", col_v=False, boutons="#f3e3c3", extra=dict(casque="#c3c7ce")),
    "mina": p(CLAIR, "carre_frange", NOIR, "ouvert", "#7d9c68", "jupe", "#3a3b42", lj=1.35, ci=CREME, tex="maille", boutons_i=True, boutons="#d8b45a", lacets=False, cs="#25242a", semelle="#25242a", col_v=False, extra=dict(cabas="#eedcb8", pompon="#b99be8")),
    "omar": p(MAT, "ras", "#1d1a1c", "ouvert", "#66794a", "cargo", "#8f4a2c", ci="#25262b", poches="quatre", manche=.68, ourlet=False, barbe="naissante", cs="#2b2a2e", semelle="#1b1a1e", taille=1.14, extra=dict(collier="#d6d9de", cles=True)),
    "zoha": p(MAT, None, NOIR, "ouvert", "#e3ab3a", "pantalon", "#2b3350", ci="#fff0d6", tex="laine", manteau=1.25, ourlet=False, poches="bas", taille=1.1, cils=True, extra=dict(hijab="#8a3357", cabas="#6d3b26")),
    "felix": p(CLAIR, "boucles_souples", "#c2541f", "pull", "#1f6b47", "pantalon", "#6b6e76", tex="maille", chemise=True, taches=True, tex_b="chine", semelle="#f4f4f4", extra=dict(montre="#f1ead8")),
    "alma": p(CLAIR, "chignon_doux", "#b9bcc4", "ouvert", "#7a2440", "jean", "#38588c", ci="#f6e6c8", tex="laine", tex_i="maille", manteau=1.15, ourlet=False, poches=None, taille=1.12, cs="#2b2a2e", semelle="#1b1a1e", extra=dict(lunettes="#a47ad8", foulard="#a88fd6", motif_f=["#ffffff", "#7a5cb8", "#f3d9f2"], fleur="#f2c94c")),
    "enzo": p(MAT, "vague", NOIR, "hoodie", "#dccbb4", "cargo", "#5d6b42", tex="chine", extra=dict(lunettes="#4a3020", dos="#33353c")),
    "celia": p(DORE, "couronne", "#6b3d22", "salopette", "#9cc4ee", "jean", "#c25d68", c2="#c25d68", manche=.45, outils=True, taches=True, cils=True, extra=dict(creoles=.12)),
    "victor": p(MAT, "arriere", "#7f858e", "combi", "#2a7480", "pantalon", "#2a7480", manche=.55, revers="#8fb0bc", outils=True, cs="#2b2a2e", semelle="#1b1a1e", taille=1.15, extra=dict(barbe="#8d9299", chiffon="#d9525a")),
    "hana": p(DORE, "vague_mi", "#6c3f94", "pull", "#e07a28", "cargo", "#4a4b52", rayures_manche=BLANC, extra=dict(collier="#e8eaee", noeud="#ffffff", creoles=.09)),
    "malik": p(FONCE, "twists", "#1a1517", "pull", "#4f86d0", "pantalon", "#c3a87c", motif="nordique", extra={}),
    "liv": p(CLAIR, "pixie", "#eadcb4", "ouvert", "#7a2a3e", "jupe", "#4a78b0", ci="#2b2a30", poches="biais", c_poche="#5a1c2c", fourrure=True, ourlet=False, collant="#33282a", plis=False, evase=.12, tex_b="jean", bottes=True, cs="#2b2a2e", semelle="#1b1a1e", cils=True, extra=dict(appareil=.5, cordon="#c99a3a")),
    "rosa": p(DORE, "boucles_longues", NOIR, "tablier", "#f49aac", "pantalon", "#2b2a30", c2="#2c5a40", tex2="laine", long=True, manche=.45, cs="#7a4527", semelle="#5a3018", cils=True, taille=1.12, extra=dict(creoles=.13, tulipes="#f7a3b4", montre="#f1ead8")),
    "dario": p(CLAIR, "arriere", "#eceae6", "costume", "#45484f", "pantalon", "#45484f", ci="#e07a28", tex="carreaux", tex_b="carreaux", manche=.84, cs="#26252a", semelle="#1b1a1e", taille=1.15, extra=dict(lunettes="#5a3a26")),
    "noor": p(DORE, "boucles_souples", "#2a201f", "scrub", "#9878dc", "cargo", "#9878dc", sous_manche=BLANC, manche=.42, taille=1.08, extra=dict(stetho=True, creoles=.07)),
    "cass": p(CLAIR, "carre_frange", NOIR, "hoodie", "#b02c50", "cargo", "#43444c", pointes="#2f8fe8", tex_b="damier", cils=True, extra=dict(chaine=True)),
    "teo": p(CLAIR, "vague", "#ad7038", "pull", "#ecd9b4", "pantalon", "#23605a", tex="maille", cs="#a5673a", extra=dict(appareil=-.12, cordon="#2e2a28")),
    "bea": p(BRUN, "afro_haut", NOIR, "ouvert", "#eeae2e", "jupe", "#7d3360", lj=1.25, ci="#fff0d6", poches="biais", c_poche="#b9801c", ourlet=False, cs="#2b2a2e", semelle="#1b1a1e", collant="#5f3823", cils=True, taille=1.05, extra=dict(bandeau="#e8743c", creoles=.13, collier="#e9b93c", sac="#33302e", cote=1)),
    "pip": p(CLAIR, "roux_bonnet", "#c04a22", "tablier", "#b04a34", "jean", "#2f466c", c2="#2f466c", tex2="jean", manche=.5, outils=True, revers_p=True, cs="#a5673a", taches=True, extra=dict(bonnet="#4f7a4c")),
    "aya": p(DORE, "queue_haute", NOIR, "survet", "#bb98ea", "pantalon", "#bb98ea", bande_cote=True, capuche=True, cils=True, joues=True, extra=dict(chouchou="#d7b6f7")),
    "sam": p(MAT, "boucles_souples", NOIR, "gilet", "#2c3a5c", "jean", "#2f3d5c", c2="#ff7058", manche=.45, extra=dict(sac="#cfa24a", cote=1)),
}


def variante(nom, **k):
    """Un figurant : la recette d'un personnage avec d'autres couleurs."""
    return {**PALETTE[nom], **k}


PALETTE.update({
    "fig1": variante("soren", peau=FONCE, cheveux="twists", cheveux_c=NOIR, c1="#4a7c59", cb="#5b4a3a", extra={}),
    "fig2": variante("mina", peau=DORE, cheveux_c="#6b3d22", c1="#6f8fd0", cb="#7a4a2c", extra={}),
    "fig3": variante("felix", peau=MAT, cheveux_c=NOIR, taches=False, c1="#e0a13a", cb="#2f3d5c", extra={}),
    "fig4": variante("imani", peau=CLAIR, cheveux="couronne", cheveux_c="#d9b45a", c1="#f7b8c8", c2="#6a7fc4", cb="#6a7fc4", taches_p=False),
    "fig5": variante("cass", peau=BRUN, cheveux="deux_chignons", c1="#3f9d8f", cb="#3a4a6a", tex_b="toile", extra={}),
    "fig6": variante("teo", peau=FONCE, cheveux="twists", cheveux_c=NOIR, c1="#8a6fc8", cb="#3a3d48", cs="#ece7dc", extra={}),
    "fig7": variante("aya", peau=CLAIR, cheveux="vague_mi", cheveux_c="#b5652a", c1="#6fc0b0", cb="#6fc0b0", extra={}),
    "fig8": variante("pip", peau=DORE, cheveux="vague", cheveux_c="#3a241a", c1="#f0c95a", c2="#4a6b4a", cb="#4a6b4a", extra={}),
    "fig9": variante("malik", peau=CLAIR, cheveux="pixie", cheveux_c="#e2c27a", c1="#c26a8a", cb="#5a6078"),
})
