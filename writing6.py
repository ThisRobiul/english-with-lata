from pathlib import Path


def expand(records, add):
    for row in Path("content/composition6.psv").read_text().splitlines():
        assert not set("<>") & set(row)
        unit,p,no,title,to,subject,body,plan,tip,task=row.split("|")
        email="@" in to
        if email:
            assert to.endswith("@example.org")
        lines=([f"To — {to}"] if email or unit!="9" else ["River School","Bogura","7 January 2026","",to+", "+("River School" if to=="The Headteacher" and no!="7" else "Hill School" if no=="7" else {"2":"Community Education Fund","3":"National Museum","4":"Hill School Debating Club","5":"Liberation War Museum","9":"Young Volunteers"}[no])])
        if unit=="9":
            lines.extend(["Subject — "+subject,"","Dear Sir or Madam,","",body.replace("^","\n"),"","Yours faithfully,","Sami","Class Six"])
            model="\n".join(lines)
        else:
            model=body
        add(6,int(unit),"Writing",title,bn=plan,en=model,tr=tip,task=task,q=[],p=int(p),a=no,review="Ready for Teacher Review",writing6=True)
