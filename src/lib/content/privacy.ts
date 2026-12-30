import type { Page } from './types.ts';

export const privacy: Record<'mn-MN' | 'en', Page> = {
	'mn-MN': {
		title: 'Нууцлалын бодлого',
		description:
			'Гэгэ толь таны талаарх ямар мэдээллийг ямар зорилгоор, хэр удаан хадгалдаг тухай.',
		updated: '2026-12-30',
		body: `Гэгэ толийг «Лателиэр Гэгэ ХХК» ажиллуулдаг. Сайт таны талаарх ямар мэдээллийг ямар зорилгоор, хэр удаан хадгалдгийг энэ хуудсанд тайлбарласан. Толь үзэх, үг хайхад бүртгэл шаардлагагүй бөгөөд таны талаарх ямар ч мэдээллийг хадгалахгүй.

Толинд буй хүний нэрс нь хүмүүсийн бүртгэл бус, нэрсийн жагсаалт юм. Хэн ямар нэртэйг харуулах мэдээлэл байхгүй.

## Бүртгэлтэй бол

- **Таны цахим шуудангийн хаяг**: зөвхөн нэвтрэх холбоос илгээх, бүртгэлд тань нэвтрэх түлхүүр (passkey) нэмэх, хасах үед мэдэгдэл илгээхэд ашиглана. Хэзээ ч бусдад харуулахгүй, татаж авах өгөгдөлд оруулахгүй, худалдахгүй бөгөөд доор дурдсан цахим шуудан хүргэх үйлчилгээнээс өөр хэнд ч өгөхгүй.
- **Таны нэр**: таны бичсэнээр хадгална. Нэрээрээ харагдахаар сонгосон бол таны оруулсан хувь нэмэр, оролцогчийн хуудас, татаж авах өгөгдөлд нэр тань нийтэд харагдана. Дугаараараа харагдахаар сонгосон бол нэрийг тань хадгалсан хэвээр байх боловч зөвхөн редакторууд харж чадах бөгөөд татаж авах өгөгдөлд оруулахгүй. **Та бүртгэлээ устгасан ч таны нэрийг хугацаагүй хадгална.**
- **Бүртгэлийн мэдээлэл**: таны эрхийн түвшин, хэзээ бүртгүүлсэн, нөхцөлийг хэзээ зөвшөөрсөн, нэрийг тань редактор шалгасан эсэх. Таныг хориглосон бол хэзээ, ямар үндэслэлээр хориглосныг мөн хадгалах бөгөөд үүнийг нийтэд харуулахгүй. Таны эрх өөрчлөгдвөл дугаараараа харагдахаар сонгосон байсан ч өөрчлөлтийн бүртгэл болон татаж авах өгөгдөлд оролцогчийн дугаараар тань нийтэд харуулна.
- **Нэр өөрчлөх баримт бичиг**: нэрээ шалгуулсан редактор нэрээ өөрчлөхийн тулд албан ёсны баримт бичгийн зураг, эсвэл PDF файл илгээнэ. Үүнийг зөвхөн бусад редактор үзэх бөгөөд хэзээ ч нийтэд харуулахгүй. Регистрийн дугаар зэрэг шаардлагагүй мэдээллийг халхалж болно.
- **Таны оруулах хувь нэмэр**: санал, засвар, дэмжлэг, эсэргүүцэл, сэтгэгдэл. Эдгээр нь нийтэд нээлттэй бөгөөд хугацаагүй хадгалагдана ([нөхцөлийг](/terms) үзнэ үү).

## Нэвтрэх

- **Нэвтрэх холбоос**: 15 минутын хугацаанд, нэг удаа ашиглах боломжтой. Сайт холбоосын хэш утга, холбоос илгээсэн цахим шуудангийн хаяг болон тухайн хаягаар хэдэн удаа холбоос хүссэнийг ойролцоогоор нэг хоног хадгална.
- **Нэвтрэлт**: күүкид санамсаргүй үүсгэсэн код хадгална. Серверт тэр кодын хэш утга, хэзээ нэвтэрсэн, хамгийн сүүлд хэзээ ашигласан (өдөрт нэг удаа тэмдэглэнэ), хэзээ дуусахыг хадгална. Нэвтрэлтийн хугацаа хамгийн сүүлд ашигласнаас хойш 30 хоногийн дараа дуусна.
- **Нэвтрэх түлхүүр (passkey)**: серверт нийтийн түлхүүр, түүнд таны өгсөн нэр, хэзээ нэмсэн, хамгийн сүүлд хэзээ ашигласан тухай мэдээллийг хадгална. Таны хурууны хээ, нүүр царайны мэдээлэл хэзээ ч таны төхөөрөмжөөс гадагш гарахгүй.

## IP хаяг

Нэг сүлжээнээс хэт олон удаа нэвтрэх холбоос хүсэхээс сэргийлж, зөвхөн таныг нэвтрэх холбоос хүсэх үед IP хаягийг тань ашиглана. IP хаягийг хүсэлтийн тоолуурт хадгалаад нэг хоногийн дотор устгана. Таны бүртгэл, оруулсан хувь нэмэртэй хамт хэзээ ч хадгалахгүй.

Нэвтрэх маягтыг Cloudflare Turnstile үйлчилгээгээр хамгаалдаг. Хөтчийг хүн ашиглаж буй эсэхийг шалгахын тулд Cloudflare таны хөтчөөс ирсэн мэдээллийг боловсруулна.

## Күүки

Сайт зөвхөн дараах таван күүкийг хадгална. \`__Host-\` угтвартай күүкийг таны хөтөч зөвхөн энэ сайтад зориулж хадгалдаг бөгөөд зөвхөн шифрлэсэн холболтоор дамжуулна. Сайтыг хөгжүүлэгч өөрийн компьютер дээр ажиллуулах үед эдгээр күүки угтваргүй байна (нэрийг нь хаалтад бичив).

- \`__Host-toli-session\` (\`toli-session\`): таны нэвтрэлт. 30 хоног хүчинтэй. Сайтыг ашиглахад хугацаа нь өдөрт нэг удаа шинэчлэгдэнэ.
- \`__Host-toli-sent\` (\`toli-sent\`): нэвтрэх холбоосыг дөнгөж илгээсэн цахим шуудангийн хаяг. «Цахим шуудангаа шалгана уу» гэсэн хуудсанд энэ хаягийг харуулна. Холбоос хүчинтэй байх 15 минутын хугацаанд хадгалагдаж, таныг нэвтэрмэгц устгана.
- \`__Host-toli-challenge\` (\`toli-challenge\`): нэвтрэх түлхүүр нэмэх, эсвэл ашиглах үед хийгдэх шалгалтын дугаар. 5 минут хадгална.
- \`toli-locale\`: таны сонгосон хэл. Таныг хэл сонгоход хөтөч үүсгэж, нэг жил хадгална.
- \`toli-face\`: монгол бичгийг харуулах үсгийн хэв. Таныг өөр хэв сонгоход хөтөч үүсгэж, нэг жил хадгална.

Хэрэглэгчийн үйлдлийг мөрдөн бүртгэхгүй. Turnstile нь Cloudflare-ийн өөрийн фреймд ажилладаг бөгөөд түүнд хадгалагдах мэдээлэл нь Cloudflare-ийнх юм.

## Цахим шуудан

Сайтын цахим захидлыг цахим шуудан хүргэх үйлчилгээгээр дамжуулан илгээдэг. Тэр үйлчилгээ таны хаяг, танд илгээх захидлыг зөвхөн хүргэх зорилгоор хүлээн авна.

Та toli@gege.mn хаягаар бичвэл бид таны цахим шуудангийн хаяг болон илгээсэн мэдээллийг тань хүлээн авна. Эдгээрийг зөвхөн танд хариу өгөх, таны илгээсэн зүйл дээр ажиллах зорилгоор ашиглана. Манай цахим шуудангийн хайрцаг өөр байгууллагын үйлчилгээнд байрладаг тул таны захидал тэнд хадгалагдана.

## Сайтын байршуулалт

Cloudflare нь сайт, өгөгдлийн сан болон файлуудыг байршуулдаг. Сайтад хандсан бүх хүсэлт түүний сүлжээгээр дамжина. Cloudflare-ийн серверүүд Монгол Улсаас гадна байрлаж байж болно.

## Зар сурталчилгаа, хэрэглэгчийн хандалтын шинжилгээ байхгүй

Сайтад зар сурталчилгаа байхгүй, хэрэглэгчийн хандалтад дүн шинжилгээ хийхгүй, үйлдлийг нь мөрдөн бүртгэхгүй. Нэвтрэх хуудасны Turnstile-ээс бусад гуравдагч талын скриптийг сайтад ачаалдаггүй.

## Мэдээлэл хадгалах хугацаа

- Таны цахим шуудангийн хаяг: бүртгэлээ устгах хүртэл.
- Таны нэр: хугацаагүй. Бүртгэлээ устгасан ч нэр тань устахгүй, гэхдээ нийтэд харагдахгүй болно.
- Нэвтрэлт: хугацаа нь дуусах хүртэл.
- Нэвтрэх холбоос: ойролцоогоор нэг хоногийн дотор устгана.
- IP хаяг: нэг хоногийн дотор устгана.
- Нэр өөрчлөх баримт бичиг: нэр өөрчлөх хүсэлтийг шийдвэрлэмэгц устгана. Хэрэв хэн ч шийдвэрлээгүй бол 30 хоногийн дотор устгана.
- Татгалзсан эсвэл хэн ч шийдвэрлээгүй нэр өөрчлөх хүсэлтийн хариу: 30 хоног.
- Таны бидэнд илгээсэн цахим шуудан: танд хариу өгөх, таны илгээсэн зүйл дээр ажиллахад шаардагдах хугацаанд.
- Таны оруулсан хувь нэмэр: хугацаагүй.

## Бидэнд хандах

Та бүртгэлийн хуудаснаасаа нэрээ өөрчлөх, нэрээрээ эсвэл дугаараараа харагдахаа сонгох, бүртгэлээ устгах үйлдлийг өөрөө хийж болно. Хориглогдсон бол бидэнд бичнэ үү. Харин нэрээ шалгуулсан редактор нэрээ өөрчлөхдөө баримт бичиг илгээх шаардлагатай.

Бид таны талаарх ямар мэдээллийг хадгалдгийг мэдэхийг хүсвэл сайтад нэвтэрдэг цахим шуудангийн хаягаасаа toli@gege.mn хаягт бичнэ үү. Тэр хаягаа ашиглах боломжгүй болсон бол энэ тухайгаа бичээрэй. Та мөн гэдгээ хэрхэн батлахыг бид хэлж өгнө.

## Өөрчлөлт

Энэ бодлогод өөрчлөлт орвол уг хуудсыг шинэчилж, дээд хэсэгт буй огноог мөн шинэчилнэ.
`
	},
	en: {
		title: 'Privacy',
		description: 'What Gege Toli keeps about you, why, and for how long.',
		updated: '2026-12-30',
		body: `Gege Toli is run by L'Atelier Gege LLC. This page says what the site keeps about you, why, and for how long. Reading and searching the dictionary needs no account, and nothing about you is kept.

The personal names in the dictionary are a list of names, not of people: nothing in it says who bears them.

## If you have an account

- **Your email address**: used only to send you sign-in links, and a notice when a passkey is added to your account or removed from it. It is never shown, never in the downloads, never sold, and given to no one but the email delivery service below.
- **Your name**: as you write it. If you choose to be shown by name, it is public on your contributions, on your contributor page and in the downloads. If you choose to be shown by number, the name is still kept, but only editors can see it, and it is not exported. **Your name is kept permanently, even after you delete your account.**
- **About the account**: your role, when you joined, when you accepted the terms, and whether an editor has checked your name. If you are blocked, the date and the reason are kept too, and are not public. If your role changes, the change is public in the log and the downloads under your contributor number, even if you are shown by number.
- **A document for a new name**: an editor whose name has been checked sends a photo or a PDF of an official document to change it. Only other editors see it, and it is never public. You can cover what is not needed, such as your registration number.
- **What you contribute**: suggestions, edits, votes and comments. These are public and kept for good (see the [terms](/terms)).

## Signing in

- **A sign-in link**: it works once, for 15 minutes. The site keeps its hash, the address it was sent to and a count of the links that address has asked for, all for about a day.
- **A session**: a cookie holds a random token. The server keeps the token's hash, when the session began, when it was last used (noted at most once a day) and when it expires, 30 days after that.
- **A passkey**: the server keeps its public key, the name you gave it, and when it was added and last used. Your fingerprint or face never leaves your device.

## IP addresses

Your IP address is used only when you ask for a sign-in link, so that one network cannot ask for too many. It is kept in a counter and deleted within a day. It is never stored with your account or your contributions.

The sign-in form is protected by Cloudflare Turnstile: to check that a person is using a browser, Cloudflare processes information from your browser.

## Cookies

The site sets these five cookies and no others. A cookie named \`__Host-\` is kept by your browser for this site alone, over an encrypted connection; when the site runs on a developer's own computer, the same cookies go without the prefix (the names in brackets).

- \`__Host-toli-session\` (\`toli-session\`): your session. It lasts 30 days, and is renewed, at most once a day, when you use the site.
- \`__Host-toli-sent\` (\`toli-sent\`): the email address a sign-in link was just sent to, which the "check your email" page shows. It lasts only as long as the link works, 15 minutes, and is cleared once you sign in.
- \`__Host-toli-challenge\` (\`toli-challenge\`): the number of a passkey check while you add or use a passkey. It lasts 5 minutes.
- \`toli-locale\`: the language you chose. Your browser sets it when you choose one, and keeps it for a year.
- \`toli-face\`: the typeface you read the script in. Your browser sets it when you choose another, and keeps it for a year.

There is no tracking. Turnstile runs in a frame of Cloudflare's own, and what it keeps there is Cloudflare's.

## Email

The site's emails are sent through an email delivery service, which receives your address and the message only to deliver it.

If you write to toli@gege.mn, we receive your address and what you send. We use them only to answer you and to work on what you sent. The mailbox is with an outside email provider, so your message is stored there.

## Hosting

Cloudflare hosts the site, its database and its files, and every request passes through its network. Its servers may be outside Mongolia.

## No ads, no analytics

There are no ads, no visitor analytics and no tracking. The site loads no third-party scripts apart from Turnstile on the sign-in page.

## How long things are kept

- Your email address: until you delete your account.
- Your name: permanently. Deleting your account does not remove it, but it is no longer shown to the public.
- A session: until it expires.
- A sign-in link: deleted within about a day.
- IP addresses: deleted within a day.
- A document for a new name: deleted once the change is decided, or within 30 days if nobody decides.
- The answer to a change of name that was declined, or that nobody decided: 30 days.
- An email you send us: as long as we need it to answer you and to work on what you sent.
- What you contribute: for good.

## Asking us

You can change your name and whether you are shown by name or by number, and delete your account, yourself on your account page. If you are blocked, write to us instead. An editor whose name has been checked must send a document to change their name.

To ask what we keep about you, write to toli@gege.mn from the address you sign in with. If you can no longer use that address, say so, and we will tell you how to show that it is you.

## Changes

If this policy changes, this page and the date at the top are updated.
`
	}
};
