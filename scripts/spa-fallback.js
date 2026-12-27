// GitHub Pages, bilinmeyen adreslerde 404.html sunar.
// index.html'i 404.html olarak kopyalayınca /projeler gibi adresler doğrudan açılabilir.
import { copyFileSync } from 'node:fs'

copyFileSync('dist/index.html', 'dist/404.html')
console.log('dist/404.html oluşturuldu (SPA yönlendirme).')
