-- No unique natural key on this table. Serialize seed writers and skip existing prompts.
begin;
lock table public.workplace_dialogues in share row exclusive mode;
with seed(level, kind, title, question, answer, distractor, en, my) as (values
 ('5','checkout','Bag','袋を一つください。','はい、一つですね。','袋はいりませんね。','One bag, please.','အိတ်တစ်လုံး ပေးပါ။'),
 ('5','checkout','Receipt','レシートをください。','はい、どうぞ。','レシートは捨てますね。','Please give me the receipt.','ပြေစာ ပေးပါ။'),
 ('5','checkout','Chopsticks','お箸を二膳ください。','二膳ですね。どうぞ。','一膳ですね。どうぞ。','Two pairs of chopsticks, please.','တူနှစ်စုံ ပေးပါ။'),
 ('4','checkout','Heating','このお弁当を温めてもらえますか。','はい、少々お待ちください。','冷たいままでいいですね。','Please heat this bento.','ဒီထမင်းဘူးကို နွှေးပေးပါ။'),
 ('4','checkout','Directions','トイレはどこですか。','店の奥にあります。','午後三時です。','Where is the restroom?','အိမ်သာ ဘယ်မှာလဲ။'),
 ('4','checkout','Separate bags','冷たい物と温かい物を分けてください。','別々の袋に入れますね。','同じ袋に入れますね。','Separate hot and cold items.','အပူနဲ့ အအေးကို ခွဲထည့်ပေးပါ။'),
 ('3','checkout','Parcel pickup','荷物を受け取りに来ました。','受取番号をお願いします。','送り先を書いてください。','I am picking up a parcel.','ပါဆယ် လာယူတာပါ။'),
 ('3','checkout','Shipping','この荷物を明日の午前中に届けたいのですが。','配送可能な時間帯を確認します。','今朝届いたそうです。','Check morning delivery availability.','မနက်ပိုင်း ပို့နိုင်မနိုင် စစ်ဆေးပါ။'),
 ('3','checkout','Tracking','荷物が今どこにあるか調べたいです。','追跡番号を教えていただけますか。','切手を何枚お求めですか。','Ask for the tracking number.','ခြေရာခံနံပါတ်ကို မေးပါ။'),
 ('2','checkout','Exchange','購入した商品に不具合があり、交換を希望しています。','申し訳ございません。商品とレシートを確認いたします。','新しい商品をもう一つお買いください。','Check the defective item and receipt.','ချို့ယွင်းနေသောပစ္စည်းနဲ့ ပြေစာကို စစ်ဆေးပါ။'),
 ('2','checkout','Split payment','会計を二回に分けていただけますか。','どの商品を別会計になさいますか。','すべてまとめて精算します。','Ask which items to ring up separately.','ဘယ်ပစ္စည်းတွေကို သီးသန့်ရှင်းချင်လဲ မေးပါ။'),
 ('2','office','在庫発注','在庫が12個あり、明日は40個売れる見込みです。不足分だけ発注するには？','28個発注します。','52個発注します。','Order only the shortfall.','လိုနေတဲ့ အရေအတွက်ကိုပဲ မှာပါ။'),
 ('1','checkout','Complaint','表示価格より高く請求されたようですが。','申し訳ございません。売り場の表示と会計記録を照合いたします。','会計後の確認は一切いたしません。','Verify the shelf price against the sale.','စင်ပေါ်ကဈေးနဲ့ ရောင်းဈေးကို တိုက်စစ်ပါ။'),
 ('1','checkout','Hiring','採用面接で応募者の勤務可能な曜日を確認してください。','ご勤務いただける曜日をお聞かせいただけますか。','来週から毎日出勤してください。','Ask about availability politely.','အလုပ်ဆင်းနိုင်တဲ့ရက်တွေကို ယဉ်ကျေးစွာမေးပါ။'),
 ('1','office','納期調整','本部は金曜納品を希望していますが、仕入先は月曜が最短とのことです。どう対応しますか。','双方に事情を説明し、代替品や分納の可否を協議します。','確認せず金曜の納品を確約します。','Negotiate a feasible alternative.','ဖြစ်နိုင်တဲ့ အစားထိုးနည်းလမ်းကို ညှိနှိုင်းပါ။')
)
insert into public.workplace_dialogues(language,level,kind,title,question,answer,distractor,en,my)
select 'ja', s.* from seed s
where not exists (
  select 1 from public.workplace_dialogues d
  where d.language='ja' and d.level in (s.level, 'N'||s.level)
    and d.kind=s.kind and d.question=s.question
);
commit;
