```latex
\usepackage{graphicx}
\usepackage[letterpaper,hmargin=0.58in,vmargin=0.54in]{geometry}
\usepackage{microtype}
\usepackage{flafter}
\usepackage{listings}
\lstset{basicstyle=\ttfamily\small,breaklines=true,columns=fullflexible}
\newtheorem{theorem}{Theorem}[section]
\newtheorem{remark}{Remark}[section]
\newtheorem{example}{Example}[section]
\setlength{\parskip}{0.35em plus 0.08em minus 0.08em}
\setlength{\textfloatsep}{0.75em plus 0.15em minus 0.15em}
\setlength{\intextsep}{0.75em plus 0.15em minus 0.15em}
\setlength{\abovecaptionskip}{0.42em}
\setlength{\belowcaptionskip}{0.12em}
\renewcommand{\topfraction}{0.85}
\renewcommand{\bottomfraction}{0.65}
\renewcommand{\textfraction}{0.12}
\renewcommand{\floatpagefraction}{0.80}
\AddToHook{env/longtable/begin}{\small}

% Keep the native metadata and title, while letting the abstract start below it.
\renewenvironment{titlepage}
  {\par\setlength{\parskip}{0pt}\let\vfill\relax
   \renewcommand{\LARGE}{\fontsize{19}{23}\selectfont}\vspace*{-1.55cm}}
  {\par\vspace{0.55em}}

% The pinned Template appends one forced page break immediately after its PDF contents.
% This short article uses the linked PDF outline and the full contents in HTML.
\newcommand{\HThreeRestoreNewPage}{\global\let\newpage\HThreeArticleNewPage}
\renewcommand{\tableofcontents}{%
  \global\let\HThreeArticleNewPage\newpage
  \global\let\newpage\HThreeRestoreNewPage}
```
