-- No unique natural key on this table. Serialize seed writers and skip existing prompts.
begin;
lock table public.workplace_dialogues in share row exclusive mode;
with seed(level, station, npc_text, choices, correct_index, hint_mm) as (values
 ('N5','checkout','袋を一つください。',jsonb_build_array('はい、一つですね。','袋はいりませんね。'),0,'အိတ်တစ်လုံး ပေးပါ။'),
 ('N5','checkout','レシートをください。',jsonb_build_array('はい、どうぞ。','レシートは捨てますね。'),0,'ပြေစာ ပေးပါ။'),
 ('N5','checkout','お箸を二膳ください。',jsonb_build_array('二膳ですね。どうぞ。','一膳ですね。どうぞ。'),0,'တူနှစ်စုံ ပေးပါ။'),
 ('N4','checkout','このお弁当を温めてもらえますか。',jsonb_build_array('はい、少々お待ちください。','冷たいままでいいですね。'),0,'ဒီထမင်းဘူးကို နွှေးပေးပါ။'),
 ('N4','checkout','トイレはどこですか。',jsonb_build_array('店の奥にあります。','午後三時です。'),0,'အိမ်သာ ဘယ်မှာလဲ။'),
 ('N4','checkout','冷たい物と温かい物を分けてください。',jsonb_build_array('別々の袋に入れますね。','同じ袋に入れますね。'),0,'အပူနဲ့ အအေးကို ခွဲထည့်ပေးပါ။'),
 ('N3','checkout','荷物を受け取りに来ました。',jsonb_build_array('受取番号をお願いします。','送り先を書いてください。'),0,'ပါဆယ် လာယူတာပါ။'),
 ('N3','checkout','この荷物を明日の午前中に届けたいのですが。',jsonb_build_array('配送可能な時間帯を確認します。','今朝届いたそうです。'),0,'မနက်ပိုင်း ပို့နိုင်မနိုင် စစ်ဆေးပါ။'),
 ('N3','checkout','荷物が今どこにあるか調べたいです。',jsonb_build_array('追跡番号を教えていただけますか。','切手を何枚お求めですか。'),0,'ခြေရာခံနံပါတ်ကို မေးပါ။'),
 ('N2','checkout','購入した商品に不具合があり、交換を希望しています。',jsonb_build_array('申し訳ございません。商品とレシートを確認いたします。','新しい商品をもう一つお買いください。'),0,'ချို့ယွင်းနေသောပစ္စည်းနဲ့ ပြေစာကို စစ်ဆေးပါ။'),
 ('N2','checkout','会計を二回に分けていただけますか。',jsonb_build_array('どの商品を別会計になさいますか。','すべてまとめて精算します。'),0,'ဘယ်ပစ္စည်းတွေကို သီးသန့်ရှင်းချင်လဲ မေးပါ။'),
 ('N2','office','在庫が12個あり、明日は40個売れる見込みです。不足分だけ発注するには？',jsonb_build_array('28個発注します。','52個発注します。'),0,'လိုနေတဲ့ အရေအတွက်ကိုပဲ မှာပါ။'),
 ('N1','checkout','表示価格より高く請求されたようですが。',jsonb_build_array('申し訳ございません。売り場の表示と会計記録を照合いたします。','会計後の確認は一切いたしません。'),0,'စင်ပေါ်ကဈေးနဲ့ ရောင်းဈေးကို တိုက်စစ်ပါ။'),
 ('N1','checkout','採用面接で応募者の勤務可能な曜日を確認してください。',jsonb_build_array('ご勤務いただける曜日をお聞かせいただけますか。','来週から毎日出勤してください。'),0,'အလုပ်ဆင်းနိုင်တဲ့ရက်တွေကို ယဉ်ကျေးစွာမေးပါ။'),
 ('N1','office','本部は金曜納品を希望していますが、仕入先は月曜が最短とのことです。どう対応しますか。',jsonb_build_array('双方に事情を説明し、代替品や分納の可否を協議します。','確認せず金曜の納品を確約します。'),0,'ဖြစ်နိုင်တဲ့ အစားထိုးနည်းလမ်းကို ညှိနှိုင်းပါ။')
)
insert into public.workplace_dialogues(id,language,level,station,npc_text,choices,correct_index,hint_mm,created_at)
select gen_random_uuid(), 'ja', s.*, now() from seed s
where not exists (
  select 1 from public.workplace_dialogues d
  where d.language='ja' and d.level in (s.level, right(s.level,1))
    and d.station=s.station and d.npc_text=s.npc_text
);
commit;
