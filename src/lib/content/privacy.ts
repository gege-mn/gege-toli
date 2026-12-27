import type { Page } from './types.ts';

export const privacy: Record<'mn-MN' | 'en', Page> = {
	'mn-MN': {
		title: 'Нууцлалын бодлого',
		description: 'Гэгэ толь таны тухай юу хадгалдаг, яагаад, хэр удаан.',
		updated: '2026-12-27',
		body: `Гэгэ толийг «Лателиэр Гэгэ ХХК» ажиллуулдаг. Сайт таны тухай юу хадгалдаг, яагаад, хэр удаан хадгалдгийг энд бичлээ. Толийг уншиж, хайхад бүртгэл хэрэггүй, таны тухай юу ч хадгалахгүй.

Толинд байгаа хүний нэр бол нэрсийн жагсаалт болохоос хүмүүсийн жагсаалт биш: аль нэр хэнийх болохыг хаана ч бичээгүй.

## Бүртгэлтэй бол

- **И-мэйл хаяг**: нэвтрэх холбоос илгээхэд л хэрэглэнэ. Хэзээ ч нийтэд харуулахгүй, татаж авах өгөгдөлд оруулахгүй, худалдахгүй. Доорх и-мэйл илгээх үйлчилгээнээс өөр хэнд ч өгөхгүй.
- **Нэр**: таны бичсэнээр. Нэрээр харагдахыг сонгосон бол оруулсан зүйл, оролцогчийн хуудас, татаж авах өгөгдөлд тань нийтэд харагдана. Дугаараар харагдахыг сонгосон бол нэрийг хадгалсаар байх ч харуулахгүй, өгөгдөлд оруулахгүй.
- **Бүртгэлийн мэдээлэл**: эрх, бүртгэл үүсгэсэн огноо, нөхцөлийг зөвшөөрсөн огноо, нэрийг тань редактор шалгасан эсэх. Эрх тань солигдвол өөрчлөлтийн бүртгэл, татаж авах өгөгдөлд оролцогчийн дугаартай тань нийтэд харагдана. Дугаараар харагдахыг сонгосон ч ийм байна.
- **Нэр солих албан бичиг**: нэрээ шалгуулсан редактор нэр солихдоо албан бичгийн зураг эсвэл PDF илгээнэ. Түүнийг зөвхөн бусад редактор харна, нийтэд хэзээ ч харуулахгүй. Регистрийн дугаар зэрэг хэрэггүй хэсгийг нь халхалж болно.
- **Оруулсан зүйл**: санал, засвар, дэмжлэг, сэтгэгдэл. Эдгээр нийтэд ил, үүрд хадгалагдана ([нөхцөлийг](/terms) үзнэ үү).

## Нэвтрэх

- **Нэвтрэх холбоос**: 15 минут хүчинтэй, нэг удаа ажиллана. Сайт түүний хэшийг л хадгална.
- **Нэвтрэлт**: күүкид санамсаргүй код хадгална. Сервер кодын хэш, хэзээ нэвтэрсэн, хамгийн сүүлд хэзээ ашигласан, хэзээ дуусахыг хадгална. Сүүлд ашигласнаас хойш 30 хоногийн дараа дуусна.
- **Нэвтрэх түлхүүр (passkey)**: сервер нийтийн түлхүүр, таны өгсөн нэр, хэзээ нэмсэн, хэзээ ашигласныг хадгална. Хурууны хээ, царай тань төхөөрөмжөөсөө гарахгүй.

## IP хаяг

Нэг сүлжээнээс хэт олон хүсэлт ирэхээс сэргийлж (жишээ нь нэвтрэх холбоосыг дахин дахин хүсэх) IP хаягийг тань түр ашиглана. Хязгаарын тоолуурт хэдхэн цаг хадгалж, нэг өдрийн дотор устгана. Бүртгэл, оруулсан зүйлтэй тань хамт хадгалахгүй.

Нэвтрэх маягтыг Cloudflare Turnstile хамгаална: хүн хөтөч ашиглаж байгааг шалгахын тулд Cloudflare хөтчийн тань мэдээллийг боловсруулна.

## Күүки

Сайт дараах таван күүки л тавина. \`__Host-\` угтвартай күүкиг хөтөч зөвхөн энэ сайтад, шифрлэсэн холболтоор хадгална. Сайтыг компьютер дээрээ ажиллуулахад тэдгээр нь угтваргүй (хаалтанд бичсэн нэрээр) тавигдана.

- \`__Host-toli-session\` (\`toli-session\`): нэвтрэлт. Ашиглах бүрд шинэчлэгдэж, 30 хоног хадгалагдана.
- \`__Host-toli-sent\` (\`toli-sent\`): нэвтрэх холбоос илгээсэн и-мэйл хаяг. «И-мэйлээ шалгана уу» хуудас түүнийг харуулна. Холбоос ажиллах 15 минутын турш л хадгалж, нэвтэрмэгц устгана.
- \`__Host-toli-challenge\` (\`toli-challenge\`): нэвтрэх түлхүүр нэмэх, ашиглах үеийн шалгалтын дугаар. 5 минут хадгалагдана.
- \`toli-locale\`: таны сонгосон хэл. Хэл сонгоход хөтөч өөрөө тавьж, нэг жил хадгална.
- \`toli-face\`: монгол бичгийг харах үсгийн хэв. Өөр хэв сонгоход хөтөч өөрөө тавьж, нэг жил хадгална.

Өөр күүки, хянах код байхгүй. Turnstile нь Cloudflare-ын цонхонд ажилладаг тул тэнд юу хадгалахыг Cloudflare өөрөө шийднэ.

## И-мэйл

Нэвтрэх холбоосыг и-мэйл илгээх үйлчилгээгээр дамжуулна. Тэр үйлчилгээ хаяг, захидлыг тань зөвхөн хүргэхэд ашиглана.

## Сайтыг хаана байршуулдаг вэ?

Сайт, өгөгдлийн сан, файлыг Cloudflare байршуулдаг, хүсэлт бүр түүний сүлжээгээр дамжина. Түүний сервер Монголоос гадна байж болно.

## Зар, статистик

Зар, зочдын статистик, хянах код байхгүй. Нэвтрэх хуудасны Turnstile-ээс өөр гадны скрипт ачаалахгүй.

## Хэр удаан хадгалдаг вэ?

- И-мэйл хаяг: бүртгэлээ устгах хүртэл.
- Нэвтрэлт: дуусах хүртэл.
- Нэвтрэх холбоос: хүчингүй болмогц устгана.
- IP хаяг: нэг өдрийн дотор устгана.
- Нэр солих албан бичиг: шийдмэгц устгана. Хэн ч шийдээгүй бол 30 хоногийн дотор устгана.
- Нэр солих хүсэлтийн хариу (татгалзсан, эсвэл хэн ч шийдээгүй): 30 хоног.
- Оруулсан зүйл: үүрд.

## Хүсэлт

Нэр, нэрээр эсвэл дугаараар харагдахаа бүртгэлийнхээ хуудаснаас өөрөө сольж, бүртгэлээ тэндээс устгаж болно. Нэрээ шалгуулсан редактор нэр солихдоо албан бичиг илгээнэ. Таны тухай юу хадгалж байгааг асуух бол [GitHub дээр](https://github.com/gege-mn/gege-toli/issues) бичээрэй. Хувийн мэдээллээ тэнд бүү бичээрэй: юу хүсэж байгаагаа л бичвэл бид хариулж, таныг мөн эсэхийг яаж батлахыг хэлнэ.

## Өөрчлөлт

Энэ бодлого өөрчлөгдвөл энэ хуудас, дээрх огноог шинэчилнэ.
`
	},
	en: {
		title: 'Privacy',
		description: 'What Gege Toli keeps about you, why, and for how long.',
		updated: '2026-12-27',
		body: `Gege Toli is run by L'Atelier Gege LLC. This page says what the site keeps about you, why, and for how long. Reading and searching the dictionary needs no account, and nothing about you is kept.

The personal names in the dictionary are a list of names, not of people: nothing in it says who bears them.

## If you have an account

- **Your email address**: used only to send you sign-in links. It is never shown, never in the downloads, never sold, and given to no one but the email delivery service below.
- **Your name**: as you write it. If you choose to be shown by name, it is public on your contributions, on your contributor page and in the downloads. If you choose to be shown by number, the name is still kept, but it is not shown or exported.
- **About the account**: your role, when you joined, when you accepted the terms, and whether an editor has checked your name. If your role changes, the change is public in the log and the downloads under your contributor number, even if you are shown by number.
- **A document for a new name**: an editor whose name has been checked sends a photo or a PDF of an official document to change it. Only other editors see it, and it is never public. What is not needed, such as your registration number, can be covered.
- **What you contribute**: suggestions, edits, votes and comments. These are public and kept for good (see the [terms](/terms)).

## Signing in

- **A sign-in link**: it works once, for 15 minutes. The site keeps only its hash.
- **A session**: a cookie holds a random token. The server keeps the token's hash, when the session began, when it was last used and when it expires: 30 days after it was last used.
- **A passkey**: the server keeps its public key, the name you gave it, and when it was added and last used. Your fingerprint or face never leaves your device.

## IP addresses

Your IP address is used briefly to limit requests from one network, for example so that sign-in links cannot be asked for too often. It is kept in the limit's counter for a few hours and deleted within a day. It is never stored with your account or your contributions.

The sign-in form is protected by Cloudflare Turnstile: to check that a person is using a browser, Cloudflare processes information from your browser.

## Cookies

The site sets these five cookies and no others. A cookie named \`__Host-\` is kept by your browser for this site alone, over an encrypted connection; when the site runs on a developer's own computer, the same cookies go without the prefix (the names in brackets).

- \`__Host-toli-session\` (\`toli-session\`): your session. Renewed each time you use the site, it lasts 30 days.
- \`__Host-toli-sent\` (\`toli-sent\`): the email address a sign-in link was just sent to, which the "check your email" page shows. It lasts only as long as the link works, 15 minutes, and is cleared once you sign in.
- \`__Host-toli-challenge\` (\`toli-challenge\`): the number of a passkey check while you add or use a passkey. It lasts 5 minutes.
- \`toli-locale\`: the language you chose. Your browser sets it when you choose one, and keeps it for a year.
- \`toli-face\`: the typeface you read the script in. Your browser sets it when you choose another, and keeps it for a year.

There is no tracking. Turnstile runs in a frame of Cloudflare's own, and what it keeps there is Cloudflare's.

## Email

Sign-in links are sent through an email delivery service, which receives your address and the message only to deliver it.

## Hosting

Cloudflare hosts the site, its database and its files, and every request passes through its network. Its servers may be outside Mongolia.

## No ads, no analytics

There are no ads, no visitor analytics and no tracking. The site loads no third-party scripts apart from Turnstile on the sign-in page.

## How long things are kept

- Your email address: until you delete your account.
- A session: until it expires.
- A sign-in link: deleted once it is no longer valid.
- IP addresses: deleted within a day.
- A document for a new name: deleted once the change is decided, or within 30 days if nobody decides.
- The answer to a change of name that was declined, or that nobody decided: 30 days.
- What you contribute: for good.

## Asking us

You can change your name and whether you are shown by name or by number, and delete your account, yourself on your account page. An editor whose name has been checked sends a document to change it. To ask what we keep about you, write [on GitHub](https://github.com/gege-mn/gege-toli/issues). Do not put personal details there: say what you need, and we will answer and tell you how to show that it is you.

## Changes

If this policy changes, this page and the date at the top are updated.
`
	}
};
