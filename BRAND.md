# Layeli Dreams — brand identity

Created with ChatGPT (logo + identity + covers), then applied to the site.

## The product
- **Main product:** a small personalized book that is **a story and a coloring book at the same time**. Every page has the story text plus a drawing to colour, where the child (or the couple) appears with **their real face**, drawn from the customer's photo. The cover is in colour.
- **Custom stories ("Sur mesure"):** a story written for the customer (love story, partner, family…), built together on WhatsApp or by phone. Not necessarily a coloring book.
- On the site, the book preview shows each page "half coloured" (part to colour, part coloured, a crayon on the line) to show the idea.

### Format (decided 29 Nov 2026)
- A4 landscape, about 20 pages: for each of the 8 scenes, the story text and a large drawing to colour with the child's real face. Plus a dedication page, a "colour your portrait" page and an end page.
- Colour soft cover, thick paper (about 160 g) so felt-tip pens don't bleed through.
- Delivered in a pouch with a small Layeli card and 6 colouring crayons.

### Preview before printing (rule)
A personalised book can't be resold if the parcel is refused. So: after the phone confirmation, we send the cover with the child's face on WhatsApp ("Envoyer l'aperçu" button in the admin order page), set the order to "Aperçu envoyé", and print only after the customer replies "OK".

### Making the real coloring pages with ChatGPT
The books are mainly coloring books: each page is one big drawing to colour plus one short sentence (added by our layout, never in the image).

What worked for "Le voyage vers la Lune" (29 Nov 2026, 19 images in about 25 minutes, on a free account):
1. First message: the style brief (in the Hub → Images → prompt « Livre de coloriage : brief de style ») describing the line art and the characters, with page 1 attached once it exists.
2. Then one message per page: "PAGE N (same style, same child): <scene>". The scenes are in `src/content/books/<slug>.ts`.
3. Extra pages: title vignette, "draw yourself" helmet, certificate frame (empty, our layout adds the text).
4. Save the originals in `design/books/<slug>/gpt/` (kept out of the public GitHub repo), then run `node design/books/build-book.mjs <slug> fr Adam boy` to get the 20-page A4 PDF and the web images for the site reader.

For a customer's order, the same chat is used with the child's photo attached, so the hero gets the child's real face.

## Brand
- **Meaning:** "Layeli" = "my nights" in Tunisian Arabic.
- **Promise:** We turn your favourite photos and memories into magical illustrated books where you and your loved ones become the heroes of your own story.
- **Main slogan:** *Votre histoire mérite un livre.* — *حكايتكم تستحق كتاب.*
- Other slogans: *Et si vous deveniez les héros ?* — *وش كان تولّيو إنتوما الأبطال؟* · *Des souvenirs qui deviennent des contes.* — *ذكريات تولّي حكايات.*
- **Tone:** magical (ordinary memories become extraordinary), tender (warmth and affection), personal (every story is unique).

## Colours
| Name | Hex | Use |
|---|---|---|
| Indigo | `#2A2463` | main colour, night magic, trust |
| Coral | `#F26F4F` | warmth, love, buttons |
| Golden star | `#F5C451` | magic, special moments |
| Story cream | `#FFF8EE` | page background |
| Dream lavender | `#E9E3F5` | soft backgrounds |

## Fonts
- Arabic: **Cairo**, as recommended by the identity.
- French: **Fraunces** for headings (soft serif that matches the logo lettering) and **Nunito** for text.

## Logo files
| File | Use |
|---|---|
| `public/brand/logo.png` | full logo (moon + lettering), footer, admin login |
| `public/brand/logo-mark.png` | moon + book icon alone |
| `public/brand/logo-word.png` | "Layeli Dreams" lettering alone |
| `src/app/icon.png`, `src/app/apple-icon.png` | browser tab and phone icons |
| `design/gpt-originals/` | original full-size images from ChatGPT (keep them) |

To rebuild the site images after changing an original, run `node design/process.mjs`.

## Story covers
Done: moon, jungle, ocean, castle, school (`public/covers/*.jpg`).

**Still to make**: the ChatGPT free plan limit was reached. Open the ChatGPT conversation "Logo created" and send these one at a time. Then download each image and upload it in **Admin → Histoires → (the story) → Couverture**.

Style reminder (already given to ChatGPT in that conversation): premium children's picture-book illustration, soft painterly gouache with paper texture, warm magical lighting, indigo / coral / gold / cream / lavender palette, portrait 2:3, **no text at all**.

1. **Notre histoire d'amour**: "Cover 6, same style but for a romantic COUPLES book: a young couple holding hands seen from behind, sitting on a hill under a huge starry indigo sky, a big golden crescent moon, little hearts made of stars, warm romantic glow, coral and gold accents. No text, portrait 2:3."
2. **Le tour du monde à deux**: "Cover 7, same style: a couple seen from behind in a coral-and-gold striped hot air balloon floating above a dreamy world at sunset, tiny landmarks below (Eiffel tower, Istanbul domes, Djerba white houses and palm trees), soft clouds. No text, portrait 2:3."
3. **Nos mille et une nuits**: "Cover 8, same style: a couple on a flying carpet above a Tunisian medina at night, white domes and a minaret, golden lanterns, a big golden crescent moon, Sidi Bou Said blue doors, 1001 nights magic. No text, portrait 2:3."
### The 12 new stories (they currently have drawn placeholder covers)
Same style reminder, then one message per cover. Upload each in Admin → Histoires.
5. **Le petit pompier**: "a little firefighter child in a red helmet on a big red fire truck with a long ladder, rescuing a cat from an olive tree, water spray sparkling, warm afternoon light"
6. **Le petit policier du quartier**: "a little police officer child with a blue cap and a magnifying glass following bicycle tracks in a cheerful Tunisian street market, a playful small dog, a pink bicycle"
7. **Le petit docteur des doudous**: "a little doctor child in a white coat with a stethoscope caring for a teddy bear, a bunny and a giraffe plush in a cozy bedroom hospital"
8. **Le pilote des nuages**: "a child flying a small orange airplane over Tunisia: Sidi Bou Said blue and white houses, olive groves, Djerba beach and the golden Tozeur desert, dolphins in the sea"
9. **Mon ami le dinosaure**: "a child hugging a friendly baby green dinosaur in a garden, a cracked spotted egg, the dinosaur reaching a ball stuck on a roof"
10. **Le trésor des pirates de Djerba**: "a child pirate with a hat in a small sailboat near Djerba, a parrot on the shoulder, a friendly octopus, a crescent-shaped island with a glowing treasure chest"
11. **Le super-héros du quartier**: "a child superhero with a coral cape flying over a cozy neighbourhood at dusk, helping a grandmother carry bags, a little bird nest"
12. **Le champion de foot**: "a child footballer scoring the winning goal in a joyful stadium with red and white flags, teammates celebrating, a golden trophy"
13. **Bienvenue, petit bébé !**: "a child gently holding the tiny hand of a newborn baby in a cradle, mobile with stars, warm family love"
14. **Mamie, Papi et moi**: "a child with grandma and grandpa in front of a white Tunisian house with blue shutters, picking olives, sunset, warm family tenderness"
15. **Le plus beau jour : notre mariage**: "a bride and groom seen from behind under a jasmine flower arch at night, golden lanterns, celebrating family silhouettes, festive and romantic"
16. **Bientôt trois**: "a couple seen from behind tenderly looking at a tiny pair of baby shoes and an ultrasound picture, a cozy nursery with stars, soft lavender light"

4. **Votre histoire sur mesure**: "Cover 9, same style: a magical open storybook glowing on a table at night, little scenes rising from its pages like dreams (a couple, a family holding hands, a child, hearts and stars), a golden quill, indigo to coral sky. No text, portrait 2:3."
