import React, {useEffect, useMemo, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {BookOpen, ClipboardList, GraduationCap, RotateCcw, Search, Shuffle, CheckCircle2, XCircle, Clock3, ChevronLeft, ChevronRight, Bookmark, BarChart3, Home, ListChecks, Trophy, History, Trash2, Medal, UserRound, Layers3} from 'lucide-react';
import data from './questions.json';
import './style.css';

const LETTERS=['A','B','C','D'];
const saved=()=>{try{return JSON.parse(localStorage.getItem('quiz5-progress')||'{}')}catch{return {}}};
const savedHistory=()=>{try{return JSON.parse(localStorage.getItem('quiz5-history')||'[]')}catch{return []}};
const savedName=()=>{try{return localStorage.getItem('quiz5-name')||'Học viên'}catch{return 'Học viên'}};
const formatHistoryDate=(value)=>new Intl.DateTimeFormat('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(value));
const fallbackSubjects=[
 {id:'htttql',name:'Hệ thống thông tin quản lý',short:'HTTTQL',description:'Quản trị nguồn lực và hệ thống thông tin trong tổ chức.',chapters:[{id:'chuong-5',name:'Chương 5'}]},
 {id:'quan-tri-san-xuat',name:'Quản trị sản xuất',short:'QTSX',description:'Quản trị quy trình, sản xuất và vận hành.',chapters:[]},
 {id:'tin-ung-dung',name:'Tin ứng dụng',short:'TINUD',description:'Ứng dụng công nghệ thông tin trong học tập và công việc.',chapters:[]}
];
function App(){
 const [page,setPage]=useState('home'), [mode,setMode]=useState('bank'), [selected,setSelected]=useState(null);
 const [idx,setIdx]=useState(0), [answers,setAnswers]=useState({}), [submitted,setSubmitted]=useState(false);
 const [pool,setPool]=useState([]), [filter,setFilter]=useState('Tất cả'), [search,setSearch]=useState('');
 const [count,setCount]=useState(20), [duration,setDuration]=useState(30), [seconds,setSeconds]=useState(0);
 const [progress,setProgress]=useState(saved()), [showExplain,setShowExplain]=useState(true), [onlyWrong,setOnlyWrong]=useState(false);
 const [history,setHistory]=useState(savedHistory), [learnerName,setLearnerName]=useState(savedName);
 const subjects=useMemo(()=>Array.isArray(data.subjects)&&data.subjects.length?data.subjects:fallbackSubjects,[ ]);
 const [subjectId,setSubjectId]=useState(subjects[0]?.id||'htttql');
 const [chapterId,setChapterId]=useState(subjects[0]?.chapters?.[0]?.id||'');
 const finishedRef=useRef(false), endRef=useRef(0);
 const [welcome,setWelcome]=useState(()=>{try{return !sessionStorage.getItem('quiz5-welcome')}catch{return true}});
 function closeWelcome(){try{sessionStorage.setItem('quiz5-welcome','1')}catch{}setWelcome(false)}
 const inProgress=page==='quiz'&&!submitted&&(mode==='exam'||Object.keys(answers).length>0);
 function go(next){if(inProgress&&!window.confirm('Bài đang làm sẽ bị hủy. Bạn chắc chắn muốn thoát?'))return false;setPage(next);return true}
 function submit(){const left=pool.length-Object.keys(answers).length;if(left&&!window.confirm(`Còn ${left} câu chưa làm. Vẫn nộp bài?`))return;finish()}
 useEffect(()=>{if(!inProgress)return;const warn=e=>{e.preventDefault();e.returnValue=''};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn)},[inProgress]);
 useEffect(()=>{const onKey=e=>{
  if(welcome){if(e.key==='Escape')closeWelcome();return}
  if(page!=='quiz'||e.ctrlKey||e.metaKey||e.altKey||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
  const k=e.key.toUpperCase(), letter=LETTERS.includes(k)?k:LETTERS[Number(k)-1];
  if(letter)choose(letter);else if(k==='ARROWLEFT')setIdx(i=>Math.max(0,i-1));else if(k==='ARROWRIGHT')setIdx(i=>Math.min(pool.length-1,i+1));
 };window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)});
 const bank=data.bank;
 const topics=useMemo(()=>['Tất cả',...new Set(bank.map(q=>q.category).filter(Boolean))],[bank]);
 const activeSubject=subjects.find(subject=>subject.id===subjectId)||subjects[0];
 const activeChapter=activeSubject?.chapters?.find(chapter=>chapter.id===chapterId);
 const filtered=useMemo(()=>bank.filter(q=>{
  const belongsToSubject=(q.subject||'htttql')===subjectId||(subjectId==='htttql'&&q.subject==='httt');
  const belongsToChapter=!chapterId||chapterId==='all'||!q.chapter||(q.chapter===chapterId)||(subjectId==='htttql'&&(chapterId==='chuong-5'||q.chapter==='5'));
  return belongsToSubject&&belongsToChapter&&(filter==='Tất cả'||q.category===filter)&&(!search||(`${q.text} ${Object.values(q.options).join(' ')}`).toLowerCase().includes(search.toLowerCase()));
 }),[bank,subjectId,chapterId,filter,search]);
 const current=pool[idx];
 useEffect(()=>{localStorage.setItem('quiz5-progress',JSON.stringify(progress))},[progress]);
 useEffect(()=>{localStorage.setItem('quiz5-history',JSON.stringify(history))},[history]);
 useEffect(()=>{localStorage.setItem('quiz5-name',learnerName)},[learnerName]);
 useEffect(()=>{if(page!=='quiz'||submitted||mode!=='exam')return;const t=setInterval(()=>setSeconds(Math.max(0,Math.ceil((endRef.current-Date.now())/1000))),500);return()=>clearInterval(t)},[page,submitted,mode]);
 useEffect(()=>{if(page==='quiz'&&mode==='exam'&&seconds===0&&!submitted)finish()},[page,mode,seconds,submitted]);
 const fmt=s=>`${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
 function openSubject(subject){setSubjectId(subject.id);setChapterId(subject.chapters?.[0]?.id||'all');setFilter('Tất cả');setSearch('');setPage('subjectsDetail')}
 function startChapter(chapter){setChapterId(chapter?.id||'all');setFilter('Tất cả');setSearch('');setPage('bank')}
 function startBank(list=filtered){if(!list.length)return;finishedRef.current=false;setMode('bank');setPool(list);setIdx(0);setAnswers({});setSubmitted(false);setSeconds(0);setPage('quiz')}
 function startExam(code){const list=data.exams[code]||[];finishedRef.current=false;setMode('exam');setSelected(code);setPool(list);setIdx(0);setAnswers({});setSubmitted(false);endRef.current=Date.now()+45*60*1000;setSeconds(45*60);setPage('quiz')}
 function randomPractice(){const list=[...filtered];for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}list.length=Math.min(list.length,Math.max(1,Math.floor(Number(count))||20));startBank(list)}
 function choose(letter){if(submitted||!pool.length||(mode==='bank'&&answers[idx]))return;setAnswers(a=>({...a,[idx]:letter}))}
 function finish(){
  if(finishedRef.current)return;
  finishedRef.current=true;
  setSubmitted(true);
  const right=pool.reduce((n,q,i)=>n+(answers[i]===q.answer?1:0),0);
  const accuracy=pool.length?Math.round(right/pool.length*100):0;
  const name=learnerName.trim()||'Học viên';
  setProgress(p=>({...p,attempts:(p.attempts||0)+1,answered:(p.answered||0)+Object.keys(answers).length,correct:(p.correct||0)+right,wrong:mode!=='bank'?(p.wrong||[]):[...new Set([...(p.wrong||[]).filter(id=>!pool.some((q,i)=>q.id===id&&answers[i]===q.answer)),...pool.filter((q,i)=>answers[i]&&answers[i]!==q.answer).map(q=>q.id)])]}));
  setHistory(h=>[{id:Date.now(),name,mode,title:mode==='exam'?`Mã đề ${selected}`:'Luyện ngân hàng',correct:right,total:pool.length,accuracy,completedAt:new Date().toISOString()},...h].slice(0,100));
 }
 const reveal=submitted||(mode==='bank'&&!!answers[idx]);
 const rightCount=pool.reduce((n,q,i)=>n+(answers[i]===q.answer?1:0),0);
 const wrongList=pool.filter((q,i)=>answers[i]!==q.answer);
 const leaderboard=history.filter(h=>h.mode==='exam').sort((a,b)=>b.accuracy-a.accuracy||b.correct-a.correct||new Date(b.completedAt)-new Date(a.completedAt)).slice(0,10);
 const completedExamCount=history.filter(item=>item.mode==='exam').length;
 const bestScore=history.length?Math.max(...history.map(item=>item.accuracy)):0;
 function back(){if(go('home'))setSubmitted(false)}
 return <div className="app">
  <aside className="sidebar"><div className="brand"><div className="brandIcon"><GraduationCap size={23}/></div><div><b>STUDY<span>FLOW</span></b><small>QUIZ • CHƯƠNG 5</small></div></div>
   <div className="navLabel">KHÔNG GIAN HỌC</div>
   <button className={page==='home'?'nav active':'nav'} onClick={back}><Home size={18}/> Tổng quan</button>
   <button className={page==='subjects'||page==='subjectsDetail'?'nav active':'nav'} onClick={()=>go('subjects')}><Layers3 size={18}/> Danh mục môn học</button>
   <button className={page==='bank'?'nav active':'nav'} onClick={()=>go('bank')}><BookOpen size={18}/> Ngân hàng câu hỏi</button>
   <button className={page==='exams'?'nav active':'nav'} onClick={()=>go('exams')}><ClipboardList size={18}/> Thi thử theo mã đề</button>
   <button className={page==='review'?'nav active':'nav'} onClick={()=>go('review')}><Bookmark size={18}/> Ôn câu sai</button>
   <button className={page==='leaderboard'?'nav active':'nav'} onClick={()=>go('leaderboard')}><Trophy size={18}/> Bảng xếp hạng</button>
   <button className={page==='history'?'nav active':'nav'} onClick={()=>go('history')}><History size={18}/> Lịch sử ôn tập</button>
   <div className="sideNote"><div className="noteIcon"><ListChecks size={18}/></div><b>Học tập chủ động</b><p>Luyện tập mỗi ngày để ghi nhớ kiến thức lâu hơn.</p></div>
   <div className="sidebarFoot">CHƯƠNG 5 · HTTT QUẢN LÝ<br/>Dữ liệu học tập lưu trên thiết bị<br/><b>Built by Dương</b></div>
  </aside>
  <main className="main">
   <header><div><div className="eyebrow">HỆ THỐNG ÔN TẬP TRỰC TUYẾN</div><h1>{page==='quiz'?'Khu vực làm bài':(page==='subjects'||page==='subjectsDetail')?'Chọn môn và chương':page==='bank'?'Ngân hàng câu hỏi':page==='exams'?'Bộ đề thi thử':page==='review'?'Ôn câu sai':page==='leaderboard'?'Bảng xếp hạng thành tích':page==='history'?'Lịch sử ôn tập':'Xin chào, cùng bắt đầu nhé!'}</h1></div><div className="avatar" title={learnerName}>{learnerName.trim().charAt(0).toUpperCase()||'S'}</div></header>
   {page==='home'&&<><section className="hero"><div><span className="tag">THƯ VIỆN TRẮC NGHIỆM VIP</span><h2>Chinh phục kiến thức<br/>theo từng môn học.</h2><p>Chọn môn, ôn theo từng chương hoặc tổng ôn toàn bộ kiến thức của môn.</p><button className="primary" onClick={()=>setPage('subjects')}>Chọn môn ôn tập <ChevronRight size={17}/></button></div><div className="heroArt"><div className="artCircle"><GraduationCap size={70}/></div><div className="floatCard"><CheckCircle2 size={17}/> Luyện tập hiệu quả</div></div></section>
    <div className="sectionHead"><div><h3>Tổng quan học tập</h3><p>Theo dõi tiến độ luyện tập của bạn</p></div></div>
    <div className="stats"><Stat icon={<BookOpen/>} label="Ngân hàng câu hỏi" value="300" sub="Câu hỏi có đáp án & giải thích"/><Stat icon={<ClipboardList/>} label="Bộ đề thi thử" value="10" sub="40 câu · 45 phút mỗi đề"/><Stat icon={<CheckCircle2/>} label="Đã trả lời" value={progress.answered||0} sub="Lượt trả lời tích lũy"/><Stat icon={<BarChart3/>} label="Tỷ lệ chính xác" value={`${progress.answered?Math.round((progress.correct||0)/progress.answered*100):0}%`} sub={`${progress.correct||0} câu đúng tích lũy`}/></div>
    <div className="twoCols"><div className="panel"><div className="panelTitle"><h3>Chọn cách ôn tập</h3><span className="muted">Gợi ý cho bạn</span></div><div className="choice" onClick={()=>setPage('subjects')}><div className="choiceIcon blue"><Layers3/></div><div><b>Chọn môn và ôn theo chương</b><p>Ba môn học, chia nhỏ theo chương hoặc tổng ôn toàn môn.</p></div><ChevronRight/></div><div className="choice" onClick={()=>setPage('exams')}><div className="choiceIcon purple"><ClipboardList/></div><div><b>Thi thử như bài kiểm tra</b><p>Làm 40 câu liên tục, có đồng hồ và chấm điểm.</p></div><ChevronRight/></div></div>
    <div className="panel progressPanel"><div className="panelTitle"><h3>Tiến độ của bạn</h3><BarChart3 size={18}/></div><div className="bigPercent">{progress.answered?Math.round((progress.correct||0)/progress.answered*100):0}<small>%</small></div><p className="muted">Độ chính xác trung bình</p><div className="bar"><i style={{width:`${progress.answered?(progress.correct||0)/progress.answered*100:0}%`}}/></div><div className="miniStats"><span>Đúng <b>{progress.correct||0}</b></span><span>Chưa đúng <b>{Math.max(0,(progress.answered||0)-(progress.correct||0))}</b></span></div></div></div>
     <div className="profileStrip"><div className="profileAvatar"><UserRound size={20}/></div><div className="profileField"><span>Tên hiển thị trên bảng thành tích</span><input value={learnerName} maxLength={30} onChange={e=>setLearnerName(e.target.value)} aria-label="Tên hiển thị"/></div><div className="profileBest"><Trophy size={17}/><span>Điểm cao nhất <b>{bestScore}%</b></span></div></div>
   </>}
   {page==='subjects'&&<>
    <div className="subjectIntro">
     <span className="tag darkTag">THƯ VIỆN BÀI TẬP</span>
     <h2>Chọn môn muốn ôn</h2>
     <p>Mỗi môn được chia theo từng chương và phần tổng ôn toàn môn.</p>
    </div>
    <div className="subjectGrid">
     {subjects.map((subject,index)=><button className="subjectCard" key={subject.id} onClick={()=>openSubject(subject)}>
      <div className={`subjectIcon subjectIcon-${index}`}><GraduationCap size={28}/></div>
      <div><span>{subject.short}</span><h3>{subject.name}</h3><p>{subject.description}</p></div>
      <div className="subjectFooter"><span>{subject.chapters?.length||0} chương</span><ChevronRight size={18}/></div>
     </button>)}
    </div>
   </>}
   {page==='subjectsDetail'&&<>
    <button className="backBtn subjectBack" onClick={()=>setPage('subjects')}><ChevronLeft size={17}/> Tất cả môn học</button>
    <div className="subjectIntro detailIntro">
     <span className="tag darkTag">{activeSubject?.short}</span>
     <h2>{activeSubject?.name}</h2>
     <p>{activeSubject?.description}</p>
    </div>
    {activeSubject?.chapters?.length?
     <>
      <div className="chapterGrid">
       {activeSubject.chapters.map(chapter=><button className="chapterCard" key={chapter.id} onClick={()=>startChapter(chapter)}>
        <div className="chapterIcon"><BookOpen size={22}/></div>
        <div><h3>{chapter.name}</h3><p>Ôn luyện theo chương</p></div>
        <ChevronRight size={18}/>
       </button>)}
      </div>
      <div className="sectionHead"><div><h3>Tổng ôn môn</h3><p>Luyện toàn bộ câu hỏi của môn trong một lượt bài.</p></div></div>
      <button className="subjectTotal" onClick={()=>startChapter({id:'all',name:'Tổng ôn toàn môn'})}>
       <div className="subjectIcon"><Layers3 size={24}/></div>
       <div><b>Tổng ôn {activeSubject.name}</b><p>Gộp tất cả chương để ôn tập tổng hợp</p></div>
       <ChevronRight size={20}/>
      </button>
     </>:
     <div className="empty subjectEmpty">
      <Layers3 size={30}/>
      <h3>Chưa có chương được tải lên</h3>
      <p>Môn này đã sẵn sàng cho dữ liệu mới. Khi thêm câu hỏi theo cấu trúc subject và chapter, các mục ôn sẽ xuất hiện tại đây.</p>
     </div>
    }
   </>}
   {page==='bank'&&<><div className="bankBreadcrumb"><span>{activeSubject?.name}</span>{chapterId&&chapterId!=='all'&&activeChapter&&<><ChevronRight size={14}/><b>{activeChapter.name}</b></>}</div><div className="toolbar"><div className="search"><Search size={18}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Tìm nội dung câu hỏi..."/></div><select value={filter} onChange={e=>setFilter(e.target.value)}>{topics.map(t=><option key={t}>{t}</option>)}</select><button className="primary" onClick={()=>startBank(filtered)} disabled={!filtered.length}>Luyện danh sách <ChevronRight size={16}/></button></div><div className="sectionHead"><div><h3>{filtered.length} câu hỏi</h3><p>Chọn một câu hỏi để bắt đầu luyện tập hoặc tạo bài ngẫu nhiên.</p></div><div className="randomBox"><input type="number" min="1" max="300" value={count} onChange={e=>setCount(e.target.value)}/><button className="softBtn" onClick={randomPractice} disabled={!filtered.length}><Shuffle size={16}/> Ngẫu nhiên</button></div></div>{filtered.length?<div className="questionGrid">{filtered.slice(0,100).map(q=><button key={q.id} className="qTile" onClick={()=>startBank([q])}><b>{String(q.id).padStart(3,'0')}</b><span>{q.text}</span><small>{q.category}</small></button>)}</div>:<div className="empty">Chưa có câu hỏi cho mục ôn này. Hãy bổ sung dữ liệu trong `src/questions.json`.</div>}{filtered.length>100&&<p className="muted center">Đang hiển thị 100 câu đầu tiên. Dùng tìm kiếm hoặc lọc chủ đề để thu hẹp danh sách.</p>}</>}
   {page==='exams'&&<><div className="introPanel"><div className="choiceIcon purple"><ClipboardList/></div><div><h3>10 mã đề tự luyện</h3><p>Mỗi mã đề gồm 40 câu trắc nghiệm. Thời gian gợi ý 45–60 phút. Hệ thống tự chấm điểm sau khi nộp bài.</p></div></div><div className="examGrid">{Object.keys(data.exams).map((code,i)=><div className="examCard" key={code}><div className="examTop"><span>ĐỀ SỐ {i+1}</span><span className="examBadge">40 CÂU</span></div><h3>Mã đề {code}</h3><p>Trắc nghiệm tổng hợp · Chương 5</p><div className="examMeta"><span><Clock3 size={15}/> 45 phút</span><span><ListChecks size={15}/> 4 lựa chọn</span></div><button className="outlineBtn" onClick={()=>startExam(code)}>Bắt đầu thi <ChevronRight size={16}/></button></div>)}</div></>}
   {page==='review'&&<><div className="introPanel"><div className="choiceIcon blue"><Bookmark/></div><div><h3>Danh sách câu cần ôn lại</h3><p>Các câu bạn từng trả lời sai sẽ được lưu trên trình duyệt này.</p></div></div><div className="questionGrid">{bank.filter(q=>(progress.wrong||[]).includes(q.id)).map(q=><button className="qTile" key={q.id} onClick={()=>startBank([q])}><b>{String(q.id).padStart(3,'0')}</b><span>{q.text}</span><small>{q.category}</small></button>)}</div>{!(progress.wrong||[]).length&&<div className="empty">Chưa có câu sai được lưu. Hãy làm một bài luyện tập nhé!</div>}</>}
   {page==='leaderboard'&&<><div className="achievementHead"><div><span className="tag darkTag">THÀNH TÍCH CỦA BẠN</span><h2>Vượt qua chính mình</h2><p>{completedExamCount} bài thi thử · Điểm cao nhất {bestScore}%</p></div><div className="nameEditor"><UserRound size={17}/><input value={learnerName} maxLength={30} onChange={e=>setLearnerName(e.target.value)} aria-label="Tên hiển thị"/></div></div>{leaderboard.length?<div className="rankingPanel"><div className="rankingHeader"><span>Hạng</span><span>Học viên</span><span>Bài làm</span><span>Đúng</span><span>Điểm</span></div>{leaderboard.map((item,index)=><div className={`rankingRow ${index<3?'topRank':''}`} key={item.id}><div className="rankBadge">{index<3?<Medal size={19}/>:index+1}</div><div className="rankName"><b>{item.name}</b><small>{formatHistoryDate(item.completedAt)}</small></div><div>{item.title}</div><div>{item.correct}/{item.total}</div><strong>{item.accuracy}%</strong></div>)}</div>:<div className="empty"><Trophy size={28}/><br/>Chưa có thành tích. Hãy hoàn thành bài thi thử đầu tiên.</div>}<p className="localNotice">Bảng xếp hạng ghi nhận lịch sử trên thiết bị/trình duyệt hiện tại.</p></>}
   {page==='history'&&<><div className="historyTools"><div><h3>Lịch sử gần đây</h3><p>{history.length} lượt đã hoàn thành</p></div>{history.length>0&&<button className="softBtn dangerBtn" onClick={()=>{if(window.confirm('Xóa toàn bộ lịch sử ôn tập trên thiết bị?'))setHistory([])}}><Trash2 size={15}/> Xóa lịch sử</button>}</div>{history.length?<div className="historyList">{history.map(item=><div className="historyRow" key={item.id}><div className={`historyIcon ${item.mode==='exam'?'examHistory':''}`}>{item.mode==='exam'?<ClipboardList size={18}/>:<BookOpen size={18}/>}</div><div className="historyMain"><b>{item.title}</b><small>{formatHistoryDate(item.completedAt)} · {item.name}</small></div><div className="historyStats"><span>{item.correct}/{item.total} câu đúng</span><strong className={item.accuracy>=70?'scoreGood':'scoreLow'}>{item.accuracy}%</strong></div></div>)}</div>:<div className="empty"><History size={28}/><br/>Chưa có lượt ôn tập nào. Hoàn thành bài làm để lưu lịch sử.</div>}</>}
   {page==='quiz'&&current&&<><div className="quizTop"><button className="backBtn" onClick={back}><ChevronLeft size={17}/> Thoát bài</button><div className="quizMeta"><span>{mode==='exam'?`MÃ ĐỀ ${selected}`:'LUYỆN TẬP NGÂN HÀNG'}</span>{mode==='exam'&&<b className={seconds<300?'time danger':'time'}><Clock3 size={16}/>{fmt(seconds)}</b>}</div></div><div className="quizLayout"><div className="quizMain"><div className="questionHead"><span>CÂU HỎI {idx+1} / {pool.length}</span><span>{current.category}</span></div><div className="bar"><i style={{width:`${(idx+1)/pool.length*100}%`}}/></div><h2 className="questionText">{current.text}</h2><div className="options">{LETTERS.map(l=><button key={l} disabled={reveal} onClick={()=>choose(l)} className={`option ${answers[idx]===l?'chosen':''} ${reveal&&l===current.answer?'correct':''} ${reveal&&answers[idx]===l&&l!==current.answer?'incorrect':''}`}><span className="letter">{l}</span><span>{current.options[l]}</span>{reveal&&l===current.answer&&<CheckCircle2 className="optionIcon"/>}{reveal&&answers[idx]===l&&l!==current.answer&&<XCircle className="optionIcon"/>}</button>)}</div>
    {reveal&&<div className={`feedback ${answers[idx]===current.answer?'good':'bad'}`}><b>{answers[idx]===current.answer?'Chính xác!':'Chưa chính xác'}</b><p>Đáp án đúng: <strong>{current.answer}</strong>{current.explanation?` — ${current.explanation}`:''}</p></div>}
    <div className="quizActions"><button className="softBtn" disabled={idx===0} onClick={()=>setIdx(i=>i-1)}><ChevronLeft size={16}/> Câu trước</button>{!submitted?<button className="primary" onClick={()=>idx===pool.length-1?submit():setIdx(i=>i+1)}>{idx===pool.length-1?'Nộp bài':'Câu tiếp theo'} <ChevronRight size={16}/></button>:<button className="primary" onClick={()=>idx===pool.length-1?back():setIdx(i=>i+1)}> {idx===pool.length-1?'Hoàn tất':'Câu tiếp theo'} <ChevronRight size={16}/></button>}</div>
   </div><aside className="quizAside"><div className="panel"><h3>Phiếu trả lời</h3><p className="muted">Chọn số câu để di chuyển</p><div className="numberGrid">{pool.map((q,i)=><button key={i} onClick={()=>setIdx(i)} className={`${i===idx?'here':''} ${answers[i]?'filled':''} ${submitted&&answers[i]===q.answer?'right':''} ${submitted&&answers[i]!==q.answer?'wrong':''}`}>{i+1}</button>)}</div><div className="legend"><span><i className="dot filledDot"/> Đã chọn</span><span><i className="dot"/> Chưa làm</span></div>{!submitted&&<button className="submitBtn" onClick={submit}>Nộp bài & xem kết quả</button>}</div>{submitted&&<div className="panel resultPanel"><div className="score">{Math.round(rightCount/pool.length*10*10)/10}<small>/10</small></div><b>Kết quả bài làm</b><p>{rightCount}/{pool.length} câu đúng</p><div className="bar"><i style={{width:`${rightCount/pool.length*100}%`}}/></div><button className="softBtn full" onClick={()=>{setIdx(0)}}>Xem lại đáp án</button></div>}</aside></div></>}
  </main>
  {welcome&&<div className="welcomeBack" onClick={closeWelcome}><div className="welcome" role="dialog" aria-modal="true" aria-labelledby="welcomeTitle" onClick={e=>e.stopPropagation()}>
   <div className="welcomeMark">D</div><h2 id="welcomeTitle">Chào bạn, mình là Dương 👋</h2>
   <p>Mình xây StudyFlow để việc ôn thi bớt “ngợp”: làm từng câu, sai đâu hiểu đó, tiến bộ mỗi ngày.</p>
   <p className="welcomeSlogan">Học ít mà đều, vào phòng thi là tự tin.</p>
   <button className="primary" autoFocus onClick={closeWelcome}>Bắt đầu ôn thôi <ChevronRight size={16}/></button>
  </div></div>}
 </div>
}
function Stat({icon,label,value,sub}){return <div className="stat"><div className="statIcon">{icon}</div><div><span>{label}</span><strong>{value}</strong><small>{sub}</small></div></div>}
createRoot(document.getElementById('root')).render(<App/>);