export const jobs=['','店長','副店長','シフトリーダー','バイト','新人バイト']
type Case={prompt:string,reply:string,wrong:string,item:number,hint?:string}
const cases:Record<number,Case[]>={
 4:[
 {prompt:'温かいお茶を、大きいサイズでお願いします。',reply:'大きい温かいお茶ですね。',wrong:'冷たいお茶ですね。',item:0,hint:'Large hot tea · လက်ဖက်ရည်ပူ အကြီး'},
 {prompt:'冷たいお茶を、小さいサイズでください。',reply:'小さい冷茶ですね。',wrong:'熱いお茶ですね。',item:1,hint:'Small iced tea · လက်ဖက်ရည်အေး အသေး'},
 {prompt:'卵入りのラーメンをお願いします。',reply:'卵入りですね。',wrong:'卵抜きですね。',item:2,hint:'Ramen with egg · ကြက်ဥပါသော ရာမန်'}],
 3:[
 {prompt:'予約票：田中様・シングル・３０１号室。チェックインをお願いします。',reply:'田中様、ご予約を確認いたしました。',wrong:'ご予約は明日です。',item:0},
 {prompt:'予約票：林様・ツイン・４０２号室。カードキーをお願いします。',reply:'林様、こちらがツインのお部屋の鍵です。',wrong:'シングルに変更します。',item:1}],
 2:[
 {prompt:'恐れ入りますが、資料をご送付いただけますか。',reply:'承知いたしました。',wrong:'うん、わかった。',item:0},
 {prompt:'明日の訪問時刻をメールでお知らせいただけますか。',reply:'かしこまりました。',wrong:'あとで言うよ。',item:1}],
 1:[
 {prompt:'納品が遅れました。契約には、遅延時の返金条項があり、領収書も確認済みです。',reply:'ご迷惑をおかけしました。契約に基づき返金を承ります。',wrong:'規則ですから何もできません。',item:0},
 {prompt:'本人の同意なしに取引先から顧客名簿の提供を求められました。',reply:'個人情報保護のため、ご要望には沿いかねます。',wrong:'名簿を直ちにお送りします。',item:1}]
}
export const interview=[
 ['お客様が「袋は結構です」と言いました。どうしますか。','袋を付けずにお渡しします。','大きい袋を付けます。'],
 ['「釣り銭」とは何ですか。','支払額と代金の差額です。','商品の値札です。'],
 ['確認して（　）お返事します。','から','まで'],
 ['お客様を待たせた時は？','大変お待たせいたしました。','ずっと待ったね。']
]
export function localCareerDialogues(level:number){
 const scenarios=(cases[level]??[]).map(row=>({kind:'career' as const,level,title:'Career Scenario',question:row.prompt,answer:row.reply,distractor:row.wrong,my:row.hint?.split(' · ').at(-1)}))
 const interviews=interview.map(([question,answer,distractor])=>({kind:'interview' as const,level,title:'Career Interview',question,answer,distractor}))
 return [...scenarios,...interviews]
}
export function scenario(level:number,round:number,rain:boolean){
 const pool=cases[level];return pool[rain&&level===4&&round%2===0?0:round%pool.length]
}
export const stationItems:Record<number,string[]>={
 4:['大・温茶','小・冷茶','卵ラーメン'],3:['301','402','503'],
 2:['資料をお送りいたします。','訪問時刻をご連絡いたします。','あとで送るよ。'],1:['承認','却下']
}

