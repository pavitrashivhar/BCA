const names = [
 'HTML|HTML5','CSS|CSS3','JavaScript|JS|ECMAScript','TypeScript|TS','React|ReactJS|React.js',
 'Next.js|NextJS','Vue|Vue.js','Angular','Svelte','Bootstrap','Tailwind CSS|Tailwind',
 'Node.js|NodeJS|Node JS','Express|Express.js','Python|Python3','Django','Flask','FastAPI',
 'Java','Spring Boot','C','C++','C#','.NET','PHP','Laravel','Go|Golang','Rust','Ruby',
 'Kotlin','Swift','Dart','Flutter','Android','iOS','SQL','MySQL','PostgreSQL|Postgres',
 'SQLite','MongoDB','Redis','Firebase','Supabase','Oracle','NoSQL','GraphQL',
 'REST|RESTful|REST APIs|REST API','API|APIs','WebSockets|WebSocket','JSON','Git','GitHub',
 'GitLab','Docker','Kubernetes|K8s','AWS|Amazon Web Services','Azure','GCP|Google Cloud',
 'CI/CD','Linux','Bash','Jenkins','Agile','Scrum','Jira','Figma','UI/UX','Excel','Tableau',
 'Power BI|PowerBI','Pandas','NumPy','TensorFlow','PyTorch','Machine Learning|ML',
 'Data Analysis|Data Analytics','Data Structures|DSA','Algorithms','OOP|Object Oriented Programming',
 'DBMS','Testing','Unit Testing|Unit Tests','Jest','Selenium','Postman','Communication','Teamwork',
 'Problem Solving|Problem-Solving','Leadership','Debugging','Responsive Design','Accessibility'
].map(line=>line.split('|'));

function contains(text,word){
  const literal=word.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/ +/g,'\\s+');
  const end=word.toLowerCase()==='c'?'(?![a-z0-9_+#])':'(?![a-z0-9_])';
  return new RegExp('(?:^|[^a-z0-9_])'+literal+end,'i').test(text);
}

export function compare(resume,job,extra=''){
  const dictionary=names.slice(), required=new Set();
  for(const word of extra.split(',').map(w=>w.trim()).filter(Boolean)){
    const group=dictionary.find(g=>g.some(x=>x.toLowerCase()===word.toLowerCase()));
    if(!group)dictionary.push([word]);
    required.add(group?.[0]||word);
  }
  const found=[],missing=[],other=[];
  for(const group of dictionary){
    const present=group.some(w=>contains(resume,w));
    if(required.has(group[0])||group.some(w=>contains(job,w))){
      (present?found:missing).push(group[0]);
    }else if(present)other.push(group[0]);
  }
  const total=found.length+missing.length;
  return {found,missing,other,total,score:total?Math.round(100*found.length/total):null};
}
