from pathlib import Path


def expand(records, add):
    for line in Path("content/gc6.psv").read_text().splitlines():
        assert not set("<>") & set(line)
        u,p,a,title,desc,form,en,tr,mistake,hint,task,key,*quiz=line.split("|")
        u,p=int(u),int(p)
        existing=[r for r in records if r["b"]=="C06_GC" and r["u"]==u and r["title"]==title]
        if not existing:
            add(6,u,"Grammar",title,bn=desc,en=en,tr=tr,q=[])
        r=existing[0] if existing else records[-1]
        assert "rule" not in r and len(quiz)==3
        r.update(p=p,a=a,rule=[form,mistake,hint,task,key],review="Ready for Teacher Review")
        if existing:
            r["bn"]+=" "+desc
            r["en"]+=" "+en
            r["tr"]+=" "+tr
        for label,item in zip(["সহজ","মাঝারি","কঠিন"],quiz):
            stem,answer,b,c,why=item.split("~")
            r["q"].append([label+" · "+stem,[answer,b,c],answer,why])
    records.sort(key=lambda r:(r["g"],r["k"],r["u"]))
