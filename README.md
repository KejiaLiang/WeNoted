Website: https://fall2026-comp307-group04.cs.mcgill.ca/
Github: https://github.com/KejiaLiang/WeNoted

## Contributions

| Yuqing Zhou | Kejia Liang, 261180895 | Leon Song, 261114374 | Mert Cezar 
| --- | --- | --- | --- |
| Database setup | Landing page | Browse page | Register |
| Saved notes page | Upload page | Note Page | Login |
| My Notes page | Navbar/footer | | |
| like-and-save.js | Frontend/Backend setup | | |


## Code not coded by us
Yuqing Zhou
- Used LLMs to write useEffect() in SavedNotes.jsx and MyNotes.jsx, but later made modifications independently when adding features. 
- Used LLMs to validate and debug MySQL queries in notes.js, courses-and-semesters.js, and like-and-save.js, but wrote the first versions independently. 
- Used LLMs to debug API calls (for minor issues: mismatched parameters, typos). 

Kejia Liang:
- Used Vite + React template for frontend setup, then modified the code to fit our needs. 
- Used LLMs to help settup the multer library (handle file uploads) and help with backend configuration. 
- Used LLM to write the useEffect() in PublicNav.jsx

Leon Song
- Used Codex for the Browse and note detail pages, their shared components and styles, the local preview fixtures, and the notes API integration and testing.

Mert Cezar 

# Additional information

Yuqing Zhou: 
- Reused Leon's Browse.css (copy-paste with very minor modifications, modifications mostly for Classname mismatches). 
- Reused getCredentials() from Kejia's PrivateNav.jsx in both SavedNotes.jsx and MyNotes.jsx. 
- Reused some of the note-card layout from Leon's Browse.jsx for note displaying, with heavy modifications (initially copied the whole note display section, but later changed around 50% of the code for debugging and refactoring; refactoring was due to the initial useNotes.js not entirely working and I didn't understand it enough to efficiently use it, so I created like-and-save.js to handle note reactions instead). 