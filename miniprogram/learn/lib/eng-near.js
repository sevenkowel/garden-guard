// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { window } from '../../dom/globals.js';
// 英语句子题的错选项和拆解（2026-12-26 课堂重做）：每句配三句「只差一个地方」的，孩子得真看懂才选得对；答完把句子拆成一块一块讲
// 一行一句：英文 ~ 词块:意思|…（* 是这一句要记住的）~ 差一点的句子=意思|…（三句）。english.js 新加句子要在这里补一行（test-learn.mjs 会查）
const RAW = String.raw`
Good morning.~Good:好的|*morning:早上~Good afternoon.=下午好。|Good evening.=晚上好。|Good night.=晚安。
Hello, I'm Tom.~Hello:你好|*I'm:我是|Tom:汤姆~Hello, he's Tom.=你好，他是汤姆。|Hello, I'm Amy.=你好，我是艾米。|Goodbye, Tom.=再见，汤姆。
Touch your nose.~*Touch:摸一摸|your:你的|nose:鼻子~Touch your ear.=摸摸你的耳朵。|Touch your mouth.=摸摸你的嘴巴。|Close your eyes.=闭上你的眼睛。
This is my face.~*This is:这是|my:我的|face:脸~This is my hand.=这是我的手。|This is your face.=这是你的脸。|This is my hair.=这是我的头发。
I like dogs.~I:我|*like:喜欢|dogs:狗~I like ducks.=我喜欢鸭子。|I have a dog.=我有一只狗。|I like cats.=我喜欢猫。
What's this? It's a cat.~*What's this:这是什么|It's:它是|a cat:一只猫~What's this? It's a bird.=这是什么？是一只鸟。|Who's this? It's Tom.=这是谁？是汤姆。|What's this? It's a pig.=这是什么？是一只猪。
How many? Five.~*How many:多少个|Five:五~How many? Four.=多少个？四个。|How old? Five.=几岁了？五岁。|How many? Nine.=多少个？九个。
I'm six.~*I'm:我（今年）|six:六（岁）~I'm seven.=我七岁。|He's six.=他六岁。|I have six.=我有六个。
What colour is it? It's red.~*What colour:什么颜色|is it:它是|red:红色~What colour is it? It's green.=它是什么颜色？是绿色。|What is it? It's a pen.=它是什么？是一支钢笔。|What colour is it? It's pink.=它是什么颜色？是粉色。
I like blue.~I:我|*like:喜欢|blue:蓝色~I like black.=我喜欢黑色。|It is blue.=它是蓝色的。|I like brown.=我喜欢棕色。
I like apples.~I:我|*like:喜欢|apples:苹果~I like pears.=我喜欢梨。|I have an apple.=我有一个苹果。|I like grapes.=我喜欢葡萄。
Do you like bananas?~*Do you like:你喜欢……吗|bananas:香蕉~Do you like peaches?=你喜欢桃子吗？|Do you have bananas?=你有香蕉吗？|I like bananas.=我喜欢香蕉。
Open the door.~*Open:打开|the door:门~Close the door.=关上门。|Open the window.=打开窗户。|Open the box.=打开盒子。
Where is my pen? It's on the desk.~*Where is:在哪里|my pen:我的钢笔|on the desk:在书桌上~Where is my pen? It's under the desk.=我的钢笔在哪？在书桌下面。|Where is my bag? It's on the desk.=我的书包在哪？在书桌上。|Where is my pen? It's on the chair.=我的钢笔在哪？在椅子上。
This is my room.~*This is:这是|my:我的|room:房间~This is my bed.=这是我的床。|This is your room.=这是你的房间。|That is my room.=那是我的房间。
The ball is under the bed.~The ball:球|is:在|*under:在……下面|the bed:床~The ball is on the bed.=球在床上。|The box is under the bed.=盒子在床底下。|The ball is under the table.=球在桌子底下。
I have a kite.~I:我|*have:有|a kite:一个风筝~I like kites.=我喜欢风筝。|I have a plane.=我有一架飞机。|I have a boat.=我有一只小船。
Look at my car.~*Look at:看|my:我的|car:小汽车~Look at my bus.=看我的公共汽车。|Look at your car.=看你的小汽车。|Look at my train.=看我的火车。
I'm hungry.~*I'm:我（现在）|hungry:饿了~I'm happy.=我很高兴。|I'm thirsty.=我渴了。|He's hungry.=他饿了。
I like noodles.~I:我|*like:喜欢|noodles:面条~I like bread.=我喜欢面包。|I want noodles.=我想要面条。|I like rice.=我喜欢米饭。
I'm thirsty.~*I'm:我（现在）|thirsty:渴了~I'm hungry.=我饿了。|She's thirsty.=她渴了。|I'm thirty.=我三十岁。
Can I have some milk?~*Can I have:我可以要……吗|some:一些|milk:牛奶~Can I have some juice?=我可以喝点果汁吗？|Do you like milk?=你喜欢牛奶吗？|Can I have some water?=我可以喝点水吗？
Put on your coat.~*Put on:穿上|your:你的|coat:外套~Take off your coat.=脱下你的外套。|Put on your hat.=戴上你的帽子。|Put on your shoes.=穿上你的鞋子。
I like this dress.~I:我|*like:喜欢|this:这条|dress:连衣裙~I like this shirt.=我喜欢这件衬衫。|I like that dress.=我喜欢那条连衣裙。|I like this skirt.=我喜欢这条短裙。
This is my father.~*This is:这是|my:我的|father:爸爸~This is my brother.=这是我的哥哥。|This is your father.=这是你的爸爸。|This is my mother.=这是我的妈妈。
I love my family.~I:我|*love:爱|my family:我的家~I love my mother.=我爱我的妈妈。|I love my friends.=我爱我的朋友们。|This is my family.=这是我的家。
He is tall.~He:他|is:是（个子）|*tall:高的~He is short.=他很矮。|She is tall.=她很高。|He is small.=他很小。
She is a girl.~*She:她|is:是|a girl:一个女孩~He is a boy.=他是个男孩。|She is a woman.=她是个女人。|I am a girl.=我是个女孩。
He is my friend.~He:他|is:是|my:我的|*friend:朋友~She is my friend.=她是我的朋友。|He is my father.=他是我的爸爸。|He is your friend.=他是你的朋友。
She is kind.~She:她|is:很|*kind:友好的~She is funny.=她很有趣。|He is kind.=他很友好。|She is thin.=她很瘦。
Let's go to the park.~*Let's:我们一起|go to:去|the park:公园~Let's go to the zoo.=我们去动物园吧。|Let's go to the shop.=我们去商店吧。|I go to the park.=我去公园。
Where is the zoo?~*Where is:在哪里|the zoo:动物园~Where is the school?=学校在哪里？|What is in the zoo?=动物园里有什么？|Where is the shop?=商店在哪里？
It's sunny today.~*It's:天气是|sunny:晴朗的|today:今天~It's snowy today.=今天下雪。|It's windy today.=今天有风。|It's cloudy today.=今天多云。
What's the weather like?~What's:什么|*the weather:天气|like:什么样~What's your name?=你叫什么名字？|What's he like?=他是什么样的人？|What do you like?=你喜欢什么？
I like spring.~I:我|*like:喜欢|spring:春天~I like summer.=我喜欢夏天。|I like autumn.=我喜欢秋天。|I like winter.=我喜欢冬天。
It's cold in winter.~It's:天气|cold:冷|*in winter:在冬天~It's hot in summer.=夏天很热。|It's cool in autumn.=秋天很凉爽。|It's warm in spring.=春天很暖和。
I can swim.~I:我|*can:会|swim:游泳~I can sing.=我会唱歌。|I can't swim.=我不会游泳。|He can swim.=他会游泳。
Can you dance? Yes, I can.~*Can you:你会……吗|dance:跳舞|Yes, I can:是的，我会~Can you draw? Yes, I can.=你会画画吗？是的，我会。|Can you dance? No, I can't.=你会跳舞吗？不，我不会。|Can you sing? Yes, I can.=你会唱歌吗？是的，我会。
I get up at seven.~I:我|*get up:起床|at seven:在七点~I get up at eleven.=我十一点起床。|I go to bed at seven.=我七点上床睡觉。|I go home at seven.=我七点回家。
It's time for school.~*It's time for:到……的时间了|school:上学~It's time for bed.=该睡觉了。|It's time for lunch.=该吃午饭了。|I like my school.=我喜欢我的学校。
Raise your arms.~*Raise:举起|your:你的|arms:胳膊~Raise your legs.=抬起你的腿。|Raise your hand.=举起你的手。|Touch your arms.=摸摸你的胳膊。
My leg hurts.~My:我的|leg:腿|*hurts:疼~My arm hurts.=我的胳膊疼。|My foot hurts.=我的脚疼。|My neck hurts.=我的脖子疼。
How much is it?~*How much:多少钱|is it:它是~How many are there?=有多少个？|How old is it?=它几岁了？|How are you?=你好吗？
I want a cake.~I:我|*want:想要|a cake:一个蛋糕~I have a cake.=我有一个蛋糕。|I want a card.=我想要一张贺卡。|I want a kite.=我想要一个风筝。
Happy birthday!~*Happy:快乐的|birthday:生日~Happy New Year!=新年快乐！|Merry Christmas!=圣诞快乐！|Good morning!=早上好！
How old are you? I'm eight.~*How old:几岁|are you:你|I'm eight:我八岁~How old are you? I'm nine.=你几岁了？我九岁。|How are you? I'm fine.=你好吗？我很好。|How old is he? He's eight.=他几岁了？他八岁。
Look at the cows.~*Look at:看|the cows:那些奶牛~Look at the horses.=看那些马。|Look at the hens.=看那些母鸡。|I like the cows.=我喜欢那些奶牛。
How many sheep? Ten.~*How many:多少只|sheep:羊|Ten:十~How many hens? Ten.=有多少只母鸡？十只。|How many sheep? Two.=有多少只羊？两只。|How many goats? Ten.=有多少只山羊？十只。
Hello! I'm Sarah.~Hello:你好|*I'm:我是|Sarah:萨拉~Hello! She's Sarah.=你好！她是萨拉。|Goodbye, Sarah!=再见，萨拉！|Hello! I'm Mike.=你好！我是迈克。
Nice to meet you.~*Nice:很高兴|to meet:见到|you:你~Nice to see you again.=很高兴又见到你。|See you tomorrow.=明天见。|Thank you very much.=非常感谢你。
This is my mother.~*This is:这是|my:我的|mother:妈妈~This is my brother.=这是我的哥哥。|This is my grandmother.=这是我的奶奶。|This is your mother.=这是你的妈妈。
Who's that man? He's my father.~*Who's:是谁|that man:那个男人|He's:他是|my father:我爸爸~Who's that woman? She's my mother.=那个女人是谁？她是我妈妈。|Who's that man? He's my uncle.=那个男人是谁？他是我叔叔。|Who's that boy? He's my brother.=那个男孩是谁？他是我弟弟。
Look! It's a panda.~*Look:看|It's:它是|a panda:一只熊猫~Look! It's a rabbit.=看！是一只兔子。|Look! It's a monkey.=看！是一只猴子。|Look! I have a panda.=看！我有一只熊猫。
I like monkeys.~I:我|*like:喜欢|monkeys:猴子~I like elephants.=我喜欢大象。|I see a monkey.=我看见一只猴子。|I like rabbits.=我喜欢兔子。
Plants are our friends.~*Plants:植物|are:是|our friends:我们的朋友~Animals are our friends.=动物是我们的朋友。|Flowers are our friends.=花是我们的朋友。|Books are our friends.=书是我们的朋友。
What's this? It's a flower.~*What's this:这是什么|It's:它是|a flower:一朵花~What's this? It's a tree.=这是什么？是一棵树。|What's this? It's a leaf.=这是什么？是一片叶子。|What's this? It's a seed.=这是什么？是一粒种子。
What colour is it?~*What colour:什么颜色|is it:它是~What is it?=它是什么？|What shape is it?=它是什么形状？|Where is it?=它在哪里？
The sky is blue.~The sky:天空|is:是|*blue:蓝色的~The sea is blue.=大海是蓝色的。|The sky is black.=天空是黑色的。|The tree is green.=树是绿色的。
How many apples?~*How many:多少个|apples:苹果~How much are the apples?=苹果多少钱？|How many carrots?=有多少根胡萝卜？|How many pears?=有多少个梨？
I have ten pencils.~I:我|*have:有|ten:十|pencils:铅笔~I have two pencils.=我有两支铅笔。|I have ten pens.=我有十支钢笔。|I see ten pencils.=我看见十支铅笔。
I have a ruler.~I:我|*have:有|a ruler:一把尺子~I have an eraser.=我有一块橡皮。|I have a book.=我有一本书。|I want a ruler.=我想要一把尺子。
Show me your pencil.~*Show me:给我看看|your:你的|pencil:铅笔~Show me your ruler.=给我看看你的尺子。|Give me your pencil.=把你的铅笔给我。|Show me your pen.=给我看看你的钢笔。
Touch your head.~*Touch:摸一摸|your:你的|head:头~Touch your hand.=摸摸你的手。|Touch your ear.=摸摸你的耳朵。|Touch your leg.=摸摸你的腿。
I have two eyes.~I:我|*have:有|two:两只|eyes:眼睛~I have two ears.=我有两只耳朵。|I have two hands.=我有两只手。|I have ten fingers.=我有十根手指。
I'd like some bread.~*I'd like:我想要|some:一些|bread:面包~I'd like some milk.=我想要些牛奶。|I have some bread.=我有一些面包。|I'd like some rice.=我想要些米饭。
Have some milk.~*Have:吃（喝）|some:一些|milk:牛奶~Have some juice.=喝点果汁吧。|Have some bread.=吃点面包吧。|Have some water.=喝点水吧。
Where is my car?~*Where is:在哪里|my car:我的小汽车~Where is my ball?=我的球在哪？|What is in my car?=我的小汽车里有什么？|Where is your car?=你的小汽车在哪？
It's under the chair.~It's:它在|*under:在……下面|the chair:椅子~It's on the chair.=它在椅子上面。|It's under the desk.=它在书桌下面。|It's in the box.=它在盒子里。
This is my new dress.~This is:这是|my:我的|*new:新的|dress:连衣裙~This is my old dress.=这是我的旧裙子。|This is my new skirt.=这是我的新短裙。|This is my new shirt.=这是我的新衬衫。
Put on your cap.~*Put on:戴上（穿上）|your:你的|cap:帽子~Take off your cap.=摘下你的帽子。|Put on your coat.=穿上你的外套。|Put on your socks.=穿上你的袜子。
How many kites do you see?~*How many:多少个|kites:风筝|do you see:你看到~How many kites do you have?=你有几个风筝？|How many birds do you see?=你看到几只鸟？|How many boats do you see?=你看到几只小船？
I see twelve.~I:我|*see:看到|twelve:十二~I see twenty.=我看到二十个。|I have twelve.=我有十二个。|I see eleven.=我看到十一个。
We have a new classroom.~We:我们|*have:有|a new:一间新的|classroom:教室~We have a big classroom.=我们有一间大教室。|We have a new computer.=我们有一台新电脑。|They have a new classroom.=他们有一间新教室。
Let's clean the window.~*Let's:我们一起|clean:擦干净|the window:窗户~Let's clean the desk.=我们来擦课桌吧。|Let's open the window.=我们打开窗户吧。|Let's clean the blackboard.=我们来擦黑板吧。
What's in your schoolbag?~*What's in:里面有什么|your:你的|schoolbag:书包~What's in your hand?=你手里有什么？|What's on your desk?=你的书桌上有什么？|What colour is your schoolbag?=你的书包是什么颜色？
An English book and a notebook.~An English book:一本英语书|*and:和|a notebook:一个笔记本~A maths book and a notebook.=一本数学书和一个笔记本。|An English book and a storybook.=一本英语书和一本故事书。|A Chinese book and a key.=一本语文书和一把钥匙。
I have a good friend.~I:我|*have:有|a good:一个好的|friend:朋友~I have a new friend.=我有一个新朋友。|He is my good friend.=他是我的好朋友。|I have a good book.=我有一本好书。
He's tall and strong.~He's:他（长得）|tall:高的|*and:又|strong:强壮的~He's short and thin.=他又矮又瘦。|She's tall and strong.=她又高又壮。|He's tall and quiet.=他又高又安静。
Is she in the study?~*Is she:她是不是（在）|in:在……里|the study:书房~Is he in the study?=他在书房吗？|Is she in the bedroom?=她在卧室吗？|She is in the study.=她在书房。
No, she isn't. She's in the kitchen.~No:不|*she isn't:她不在|in the kitchen:在厨房里~Yes, she is. She's in the kitchen.=是的，她在。她在厨房。|No, she isn't. She's in the bathroom.=不，她不在。她在浴室。|No, he isn't. He's in the kitchen.=不，他不在。他在厨房。
What would you like for dinner?~What:什么|*would you like:你想要|for dinner:晚饭吃~What would you like for lunch?=午饭你想吃什么？|What time is dinner?=晚饭是几点？|What would you like for breakfast?=早饭你想吃什么？
I'd like some soup.~*I'd like:我想要|some:一些|soup:汤~I'd like some beef.=我想吃点牛肉。|I have some soup.=我有一些汤。|I'd like some noodles.=我想吃点面条。
How many people are there in your family?~*How many people:多少人|are there:有|in your family:在你家~How many books are there in your bag?=你的书包里有几本书？|How old are you?=你几岁了？|How many people are there in your class?=你们班有多少人？
My uncle is a doctor.~My uncle:我叔叔|is:是|*a doctor:一名医生~My uncle is a driver.=我叔叔是司机。|My aunt is a doctor.=我阿姨是医生。|My uncle is a cook.=我叔叔是厨师。
Where's the library?~*Where's:在哪里|the library:图书馆~Where's the playground?=操场在哪里？|What's in the library?=图书馆里有什么？|Where's the art room?=美术教室在哪里？
It's on the second floor.~It's:它在|on:在……上|*the second floor:二楼~It's on the first floor.=它在一楼。|It's next to the library.=它在图书馆旁边。|It's on the third floor.=它在三楼。
What time is it? It's nine o'clock.~*What time:几点|is it:现在是|nine o'clock:九点~What time is it? It's five o'clock.=几点了？五点了。|What day is it? It's Monday.=今天星期几？星期一。|What time is it? It's ten o'clock.=几点了？十点了。
It's time for lunch.~*It's time for:到……的时间了|lunch:午饭~It's time for dinner.=该吃晚饭了。|It's time for PE class.=该上体育课了。|It's time to go to bed.=该睡觉了。
What's the weather like in Beijing?~*What's the weather like:天气怎么样|in Beijing:在北京~What's the weather like today?=今天天气怎么样？|What time is it in Beijing?=北京现在几点？|What's the weather like in Sydney?=悉尼天气怎么样？
It's rainy today.~It's:天气是|*rainy:下雨的|today:今天~It's windy today.=今天刮风。|It's snowy today.=今天下雪。|It's cloudy today.=今天多云。
Are these carrots?~*Are these:这些是……吗|carrots:胡萝卜~Are those carrots?=那些是胡萝卜吗？|Are these potatoes?=这些是土豆吗？|These are carrots.=这些是胡萝卜。
What are those? They're horses.~*What are those:那些是什么|They're:它们是|horses:马~What are these? They're horses.=这些是什么？是马。|What are those? They're cows.=那些是什么？是奶牛。|What are those? They're hens.=那些是什么？是母鸡。
Are these yours?~*Are these:这些是……吗|yours:你的~Are these hers?=这些是她的吗？|Is this yours?=这是你的吗？|Are those yours?=那些是你的吗？
Whose coat is this? It's mine.~*Whose:谁的|coat:外套|is this:这是|mine:我的~Whose coat is this? It's his.=这是谁的外套？是他的。|Whose hat is this? It's mine.=这是谁的帽子？是我的。|What colour is this coat? It's red.=这件外套是什么颜色？是红色。
Can I help you?~*Can I:我可以……吗|help:帮助|you:你~Can you help me?=你能帮帮我吗？|Can I try it on?=我可以试穿吗？|Can I have one?=我可以要一个吗？
How much is this skirt?~*How much:多少钱|is:是|this skirt:这条裙子~How much is this scarf?=这条围巾多少钱？|How long is this skirt?=这条裙子有多长？|How much is this umbrella?=这把雨伞多少钱？
What's he like? He's kind.~*What's he like:他什么样|He's:他很|kind:和蔼的~What's he like? He's strict.=他什么样？他很严格。|What does he like? He likes tea.=他喜欢什么？他喜欢茶。|What's she like? She's shy.=她什么样？她很害羞。
Is she strict? Yes, she is.~*Is she:她是不是|strict:严格的|Yes, she is:是的~Is she strict? No, she isn't.=她严格吗？不严格。|Is he strict? Yes, he is.=他严格吗？是的。|Is she polite? Yes, she is.=她有礼貌吗？是的。
What do you have on Mondays?~What:什么（课）|*do you have:你有|on Mondays:在每个星期一~What do you do on Mondays?=你星期一做什么？|What do you have on Fridays?=你星期五上什么课？|What do you have for lunch?=你午饭吃什么？
I often read books on the weekend.~I:我|*often:经常|read books:看书|on the weekend:在周末~I often watch TV on the weekend.=我周末经常看电视。|I often read books on Mondays.=我星期一经常看书。|I often wash clothes on the weekend.=我周末经常洗衣服。
What would you like to eat?~What:什么|*would you like:你想要|to eat:吃~What would you like to drink?=你想喝什么？|What do you like to do?=你喜欢做什么？|Where would you like to eat?=你想在哪里吃？
I'd like a sandwich, please.~*I'd like:我想要|a sandwich:一个三明治|please:请~I'd like a hamburger, please.=请给我一个汉堡包。|I'd like an ice cream, please.=请给我一个冰淇淋。|I'd like some salad, please.=请给我一些沙拉。
What can you do?~What:什么|*can you:你会|do:做~What do you do?=你是做什么工作的？|What can he do?=他会做什么？|What are you doing?=你正在做什么？
I can swim. I can't cook.~I can:我会|swim:游泳|*I can't:我不会|cook:做饭~I can cook. I can't swim.=我会做饭。我不会游泳。|I can swim. I can't sing.=我会游泳。我不会唱歌。|I can dance. I can't cook.=我会跳舞。我不会做饭。
There is a big bed.~*There is:有（一个）|a big:一张大的|bed:床~There is a small bed.=有一张小床。|There are two big beds.=有两张大床。|There is a big clock.=有一个大时钟。
There are two plants beside the window.~*There are:有（好几个）|two plants:两盆植物|beside:在……旁边|the window:窗户~There are two photos beside the window.=窗户旁边有两张照片。|There are two plants on the desk.=书桌上有两盆植物。|There is a bike beside the window.=窗户旁边有一辆自行车。
Is there a river in the park?~*Is there:有没有|a river:一条河|in the park:在公园里~Is there a lake in the park?=公园里有湖吗？|There is a river in the park.=公园里有一条河。|Is there a river in the village?=村庄里有河吗？
Are there any tall buildings?~*Are there any:有没有（好几个）|tall:高的|buildings:楼房~Are there any small houses?=有小房子吗？|There are many tall buildings.=有很多高楼。|Are there any tall trees?=有高大的树吗？
When do you get up?~*When:什么时候|do you:你|get up:起床~When do you go to bed?=你什么时候睡觉？|Why do you get up early?=你为什么早起？|When do you eat breakfast?=你什么时候吃早饭？
I usually go for a walk after dinner.~I:我|*usually:通常|go for a walk:去散步|after dinner:晚饭后~I usually go shopping after dinner.=我通常晚饭后去购物。|I usually go for a walk after lunch.=我通常午饭后去散步。|I sometimes go for a walk after dinner.=我有时晚饭后去散步。
Which season do you like best?~*Which season:哪个季节|do you like:你喜欢|best:最~Which book do you like best?=你最喜欢哪本书？|Why do you like winter best?=你为什么最喜欢冬天？|Which sport do you like best?=你最喜欢哪项运动？
Winter. I can make a snowman.~Winter:冬天|*I can:我可以|make a snowman:堆雪人~Summer. I can go swimming.=夏天，我可以去游泳。|Autumn. I can pick apples.=秋天，我可以摘苹果。|Spring. I can have a picnic.=春天，我可以去野餐。
When is the sports meet?~*When is:是什么时候|the sports meet:运动会~Where is the sports meet?=运动会在哪里？|When is the art show?=美术展是什么时候？|When is the school trip?=学校郊游是什么时候？
It's in April.~It's:它在|*in:在（几月）|April:四月~It's in August.=在八月。|It's in October.=在十月。|It's on Monday.=在星期一。
When is the art show? It's on May 1st.~*When is:是什么时候|the art show:美术展|on May 1st:在五月一日~When is the art show? It's on May 3rd.=美术展是什么时候？五月三日。|When is the maths test? It's on May 1st.=数学考试是什么时候？五月一日。|When is the art show? It's on June 1st.=美术展是什么时候？六月一日。
When is your birthday?~*When is:是什么时候|your:你的|birthday:生日~When is her birthday?=她的生日是什么时候？|How old are you?=你几岁了？|When is Mother's Day?=母亲节是什么时候？
Whose dog is it? It's mine.~*Whose:谁的|dog:狗|is it:它是|mine:我的~Whose dog is it? It's yours.=这是谁的狗？是你的。|Whose bike is it? It's mine.=这是谁的自行车？是我的。|Where is the dog? It's here.=狗在哪里？在这里。
Is he drinking water?~*Is he:他是不是正在|drinking:喝|water:水~Is she drinking water?=她在喝水吗？|Is he eating lunch?=他在吃午饭吗？|Does he like water?=他喜欢水吗？
What are they doing?~What:什么|*are they:他们正在|doing:做~What is he doing?=他在做什么？|Where are they going?=他们要去哪里？|What are you doing?=你在做什么？
Keep your desk clean.~*Keep:保持|your desk:你的书桌|clean:干净的~Keep your room clean.=保持你的房间整洁。|Keep to the right.=靠右走。|Clean your desk now.=现在就擦你的书桌。
`;
export const NEAR = Object.fromEntries(RAW.trim().split('\n').map((l) => {
  const [e, p, v] = l.split('~');
  return [e, {
    parts: p.split('|').map((x) => { const hi = x[0] === '*'; const [w, z] = (hi ? x.slice(1) : x).split(':'); return hi ? [w, z, 1] : [w, z]; }),
    near: v.split('|').map((x) => x.split('=')),
  }];
}));
