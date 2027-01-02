<?php
declare(strict_types=1);
ini_set('display_errors','0');
header('Content-Type: application/json');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
const DIR=__DIR__.'/../data/';
const PAGE=512, PAGES=128;
function fail(int $code): never {http_response_code($code);exit('{}');}
function saveFile(string $file,array $value): void {
    $json=json_encode($value,JSON_THROW_ON_ERROR);
    if(file_put_contents($file.'.tmp',$json)!==strlen($json)||!rename($file.'.tmp',$file))fail(503);
}
function loadFile(string $file,array $default=[]): array {
    return is_file($file)?json_decode(file_get_contents($file),true,12,JSON_THROW_ON_ERROR):$default;
}
// Keep completed visits out of the high-frequency position updates.
function visit(array $p,string $status): array {
    return ['name'=>$p['name'],'mode'=>$p['mode']??str_replace('seat-','',$p['sport']),
        'start'=>$p['since'],'end'=>$p['seen'],'status'=>$status];
}
function pagePath(int $page): string {return DIR.'snow'.($page%PAGES).'.json';}
function number(mixed $v,float $min,float $max): float {
    if(!(is_int($v)||is_float($v))||!is_finite($v)||$v<$min||$v>$max)fail(422);
    return round($v,3);
}
function snapshot(array $in): array {
    $name=$in['name']??null;
    if(!is_string($name)||!preg_match('/^[\p{L}\p{N}][\p{L}\p{M}\p{N} ._-]{0,19}$/uD',$name)||trim($name)!==$name)fail(422);
    $sport=$in['sport']??null;
    if(!in_array($sport,['ski','board','sled','ratrac','flight','speed','foot','seat-ski','seat-board'],true))fail(422);
    $look=$in['look']??[];
    if(!is_array($look))fail(422);
    $colors=['coat'=>'#b6d01a','pants'=>'#ff8400','helmetColor'=>'#2a2a2e'];
    foreach($colors as $key=>$default){
        $color=$look[$key]??$default;
        if(!is_string($color)||!preg_match('/^#[0-9a-f]{6}$/iD',$color))fail(422);
        $colors[$key]=$color;
    }
    $colors['hat']=($look['hat']??false)===true;
    $p=['name'=>$name,'sport'=>$sport,'look'=>$colors];
    foreach(['x'=>[-500,6500],'z'=>[-500,6500],'y'=>[0,8000],'heading'=>[-7,7],'v'=>[0,250]] as $k=>$range)
        $p[$k]=number($in[$k]??null,...$range);
    foreach(['air','t','travel','trackTravel','beat','spinAngle','course','vy'] as $k)$p[$k]=number($in[$k]??0,-1e7,1e7);
    foreach(explode(' ','edge tuck skid fist dance bank pitch swing inflation lift seated compress brake throttle plant slip sip flare descend') as $k)
        $p[$k]=number($in[$k]??0,-10,10);
    foreach(['switched','blade','reverse','launched','ground'] as $k)$p[$k]=($in[$k]??false)===true;
    $p['voice']=in_array($in['voice']??null,['KeyH','KeyA'],true)?$in['voice']:'';
    return $p;
}
if($_SERVER['REQUEST_METHOD']!=='POST')fail(405);
if(($_SERVER['CONTENT_TYPE']??'')!=='application/json'||($_SERVER['HTTP_X_RIDE']??'')!=='1'||($_SERVER['HTTP_SEC_FETCH_SITE']??'same-origin')!=='same-origin')fail(403);
if((int)($_SERVER['CONTENT_LENGTH']??0)>4096)fail(413);
$raw=file_get_contents('php://input',false,null,0,4097);
if(strlen($raw)>4096)fail(413);
$in=json_decode($raw,true,5);
if(!is_array($in))fail(400);
$op=$in['op']??'sync';
$admin=in_array($op,['list','reset','kick'],true);
if(!$admin&&!in_array($op,['sync','leave'],true))fail(400);
if(!$admin){
    $token=$in['token']??'';
    if(!is_string($token)||!preg_match('/^[a-f0-9]{48}$/D',$token))fail(403);
    $id=substr(hash('sha256',$token),0,24);
    if($op==='sync')$p=snapshot($in);
}
umask(0077);
if(trim((string)@file_get_contents(DIR.'.htaccess'))!=='Require all denied')fail(503);
$lock=fopen(DIR.'lock','c');
if(!$lock||!flock($lock,LOCK_EX))fail(503);
$now=microtime(true);
$ip=hash('sha256',$_SERVER['REMOTE_ADDR'].($admin?'admin':'play'));
$rates=loadFile(DIR.'rates.json');
$limit=$admin?12:100;
[$time,$credit]=$rates[$ip]??[$now,$limit];
$credit=min($limit,$credit+($now-$time)*($admin?1:75));
if($credit<1)fail(429);
$rates[$ip]=[$now,$credit-1];
saveFile(DIR.'rates.json',array_slice($rates,-256,null,true));
if($admin){
    $hash=@file_get_contents(DIR.'admin.hash');
    if(!$hash||!is_string($in['password']??null)||!password_verify($in['password'],trim($hash)))fail(403);
}
$db=loadFile(DIR.'world.json',['online'=>[],'bans'=>[],'epoch'=>bin2hex(random_bytes(8)),'next'=>0,'days'=>[]]);
$online=&$db['online'];
$finished=[];
foreach($online as $key=>$r)if($now-$r['seen']>12){
    $finished[]=visit($r,'Timed out');
    unset($online[$key]);
}
$db['bans']=array_filter($db['bans'],fn($end)=>$end>$now);
$today=gmdate('Y-m-d');
$db['days'][$today]??=['sessions'=>0,'metres'=>0];
$db['days']=array_slice($db['days'],-30,null,true);
$out=[];
if($op==='reset'){
    $db['epoch']=bin2hex(random_bytes(8));$db['next']=0;
    for($i=0;$i<PAGES;$i++)if(is_file(pagePath($i)))unlink(pagePath($i));
}elseif($op==='kick'){
    $key=$in['id']??'';
    if(!is_string($key)||!isset($online[$key]))fail(404);
    $finished[]=visit($online[$key],'Kicked');
    $db['bans'][$key]=$now+900;unset($online[$key]);
    $db['bans']=array_slice($db['bans'],-100,null,true);
}elseif($op==='leave'){
    if(isset($online[$id]))$finished[]=visit($online[$id],'Left');
    unset($online[$id]);
}
elseif(!$admin){
    if(isset($db['bans'][$id]))fail(403);
    $prev=$online[$id]??null;
    if(!$prev&&count($online)>=16)fail(503);
    if($prev&&$now-$prev['seen']<.09)fail(429);
    $p['mode']=str_replace('seat-','',$p['sport']);
    if($prev){
        $old=visit($prev,'Changed');
        if($p['mode']==='foot')$p['mode']=$old['mode'];
        if($old['name']!==$p['name']||$old['mode']!==$p['mode']){
            $finished[]=$old;
            $prev=null;
        }
    }
    if(!$prev)$db['days'][$today]['sessions']++;
    $p+=['id'=>$id,'seen'=>$now,'since'=>$prev['since']??$now];
    // Seat allocation runs under the same exclusive lock as presence updates.
    $kind=$in['carrier']??null;
    if($kind!==null){
        if(!is_string($kind)||!preg_match('/^(bar|up|down|chair(?:[0-9]|1[0-2]))$/D',$kind))fail(422);
        $tram=$kind==='up'||$kind==='down';
        $capacity=$tram?16:($kind==='bar'?2:($kind==='chair0'?8:5));
        $ticket=$prev['ticket']??null;
        if(($ticket['kind']??null)!==$kind||($ticket['nonce']??null)!==($in['nonce']??0)){
            $nonce=(int)number($in['nonce']??0,0,2147483647);
            $groups=[];
            foreach($online as $other){
                $t=$other['ticket']??null;
                if(!$t||$other['id']===$id||$t['kind']!==$kind)continue;
                $groups[$t['trip']][$t['seat']]=$t;
            }
            $ticket=null;$last=0;
            foreach($groups as $seats){
                $t=reset($seats);
                $last=max($last,$t['depart']);
                if($t['depart']<$now+.65||count($seats)>=$capacity)continue;
                if($ticket&&$ticket['depart']<=$t['depart'])continue;
                $ticket=$t;
                for($i=0;isset($seats[$i]);$i++){}
                $ticket['seat']=$i;
            }
            if(!$ticket){
                $depart=$now+($tram?7.9:6);
                if(!$tram&&$last){
                    // Match the carrier spacing computed from each mapped loop.
                    $period=$kind==='bar'?8.6:[7.857269,7.896459,7.836114,7.833772,7.864918,7.865690,7.802587,7.863141,7.841809,7.068465,7.649589,7.776808,7.905529][(int)substr($kind,5)];
                    $depart=$last+max(1,ceil(($now+4-$last)/$period))*$period;
                }
                $ticket=['kind'=>$kind,'seat'=>0,'trip'=>bin2hex(random_bytes(8)),
                    'depart'=>$depart,'rate'=>1,'sample'=>$now,'progress'=>$now-$depart];
            }
            $ticket['nonce']=$nonce;
        }
        // The lowest occupied place controls fast-forward for the whole cabin.
        $leader=true;
        foreach($online as $other){
            $t=$other['ticket']??null;
            if(!$t||$other['id']===$id||$t['trip']!==$ticket['trip'])continue;
            if($t['seat']<$ticket['seat'])$leader=false;
            if($t['sample']>$ticket['sample']){
                foreach(['progress','sample','rate'] as $field)$ticket[$field]=$t[$field];
            }
        }
        $ticket['progress']+=($now-$ticket['sample'])*$ticket['rate'];
        $ticket['sample']=$now;
        if($tram&&$leader&&$ticket['progress']>=0)$ticket['rate']=($in['fast']??false)===true?10:1;
        $ticket['leader']=$leader;
        $p['ticket']=$ticket;
    }
    // Retain simultaneous events across polls. Only server timestamps go on the wire.
    $p['sounds']=[];
    $sounds=$in['sounds']??[];
    if(!is_array($sounds))fail(422);
    foreach(['KeyA','KeyH','ouch','rustle','gulp'] as $key){
        $last=$prev['sounds'][$key]??0;
        if((($sounds[$key]??false)===true||$p['voice']===$key)&&$now-$last>=.2)$last=$now;
        if($now-$last<1.6)$p['sounds'][$key]=$last;
    }
    foreach(['KeyH','KeyA'] as $key)if(($p['sounds'][$key]??0)>($p['said']??0)){
        $p['voice']=$key;$p['said']=$p['sounds'][$key];
    }
    $online[$id]=$p;
    if($prev&&$prev['sport']===$p['sport']&&$now-$prev['seen']<1.5){
        $dist=hypot($p['x']-$prev['x'],$p['z']-$prev['z']);
        if($dist>.04&&$dist<min(65,3+($now-$prev['seen'])*140)){
            $db['days'][$today]['metres']+=round($dist,2);
            if($prev['ground']&&$p['ground']&&in_array($p['sport'],['ski','board','speed','flight','sled','ratrac'],true)){
                $n=$db['next']++;$file=pagePath(intdiv($n,PAGE));
                $rows=$n%PAGE?loadFile($file):[];
                $rows[]=[$n,time(),$id,$p['sport'],$prev['x'],$prev['z'],$p['x'],$p['z'],$p['heading'],$p['blade']&&!$p['reverse']];
                saveFile($file,$rows);
            }
        }
    }
    $cursor=($in['epoch']??'')===$db['epoch']&&is_int($in['cursor']??null)?$in['cursor']:0;
    $cursor=max(0,(intdiv($db['next'],PAGE)-PAGES+1)*PAGE,min($db['next'],$cursor));
    $rows=[];
    for($j=0;$j<4&&$cursor<$db['next'];$j++){
        $page=intdiv($cursor,PAGE);
        foreach(loadFile(pagePath($page)) as $row)
            if($row[0]>=$cursor&&$row[0]<$db['next']&&$row[1]>$now-172800)$rows[]=$row;
        $cursor=min($db['next'],($page+1)*PAGE);
    }
    $out=['id'=>$id,'rows'=>$rows,'cursor'=>$cursor];
}
if($finished||$admin||($db['pruneAt']??0)<=$now){
    $file=DIR.'sessions.json';
    $past=loadFile($file);
    $history=array_filter(array_merge($past,$finished),fn($r)=>$r['end']>$now-30*86400);
    usort($history,fn($a,$b)=>$b['end']<=>$a['end']);
    $history=array_slice($history,0,1000);
    if($history!==$past)saveFile($file,$history);
    $db['pruneAt']=$now+3600;
    if($admin)$out['sessions']=array_merge(array_map(fn($p)=>visit($p,'Online'),array_values($online)),$history);
}
saveFile(DIR.'world.json',$db);
flock($lock,LOCK_UN);
if($admin)$out+=['days'=>$db['days'],'bytes'=>array_sum(array_map('filesize',glob(DIR.'*.json')))];
echo json_encode($out+['epoch'=>$db['epoch'],'now'=>$now,'online'=>array_values($online)],JSON_THROW_ON_ERROR);
