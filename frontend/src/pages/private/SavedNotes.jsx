/*
Feature owner: Yuqing Zhou
Reused the note-card layout from Leon's Browse.jsx (between <section> and </section>). 
Reused getCredentials() from Kejia's PrivateNav.jsx. 
(reusage was after debugging and/or modifications)
*/
import {Link} from 'react-router-dom';
import {useState, useEffect} from 'react';
import {Icon, NoteLayout, Reaction, Status} from '../../notes/NoteUI';
import {dateLabel, useNotes} from '../../notes/useNotes';
import './SavedNotes.css';

function SavedNotes(){
    const [course, setCourse] = useState("all courses");
    const [semester, setSemester] = useState("all semesters");
    const [sort, setSort] = useState("Most Recently Saved");
    const [courseOptions, setCourseOptions] = useState([]);
    const [semesterOptions, setSemesterOptions] = useState([]);
    const [actionError, setActionError] = useState('');
    const [email, setEmail] = useState('');

    const [data, setData] = useState([]);
    
    // Set up course and semester options when the page loads
    useEffect(() => {
        async function loadOptions() {
            try {
            const userEmail = await getCredentials();
            await getSavedNotes(userEmail);
            await updateCourses(userEmail, "all semesters");
            await updateSemesters(userEmail, "all courses");
            } catch (error) {
            console.error(error);
            setActionError(error.message);
            }
        }
        loadOptions();
    }, []);

    // Get the user's email
    async function getCredentials(){
        const ticket = localStorage.getItem("ticket"); 

        const response = await fetch('/api/auth/getUser', {
            method: "POST",
            headers: {
            'Content-Type': 'application/json'
            },
            body: JSON.stringify({ticket})
        })

        if (!response.ok){
            throw new Error(`Auth failed: ${response.status}`);
        }

        const user = await response.json();

        setEmail(user.email);

        return user.email;
    }

    // Get all saved notes
    async function getSavedNotes(email) {
        const response = await fetch(`/api/notes/saved-notes?email=${encodeURIComponent(email)}`, {
            method: 'GET',
            cache: 'no-store'
        })

        if (!response.ok){
            throw new Error(`Failed to get saved notes: ${response.status}`);
        }

        const notes = await response.json();

        setData(notes);

        return notes;
    }

    // Get from the database the courses that the saved notes have
    //  + an "all courses" option. 
    // Subjected to selected semester. 
    async function getCourseOptions(email, semester){
        const response = await fetch(`/api/courses-and-semesters/getCoursesForSavedNotes?email=${encodeURIComponent(email)}&semester=${encodeURIComponent(semester)}`, {
            method: 'GET',
            cache: 'no-store'
        })

        if (!response.ok){
            throw new Error(`Failed to get course options: ${response.status}`);
        }

        const courses = await response.json();

        const noSelection = ["All Courses"];

        return [
        ...noSelection,
        ...courses.map(item => item.course_id)
        ];
    }

    // Get from the database the semesters that the saved notes have
    //  + an "all semesters" option.
    // Subjected to selected course.
    async function getSemesterOptions(email, course){
        const response = await fetch(`/api/courses-and-semesters/getSemestersForSavedNotes?email=${encodeURIComponent(email)}&course=${encodeURIComponent(course)}`, {
            method: 'GET',
            cache: 'no-store'
        })

        if (!response.ok){
            throw new Error(`Failed to get semester options: ${response.status}`);
        }

        const semesters = await response.json();

        const noSelection = ["All Semesters"];

        return [
        ...noSelection,
        ...semesters.map(item => item.semester)
        ];
    }

    // Create course options in html
    function listCourses(){
        const options = [];
        for (const course of courseOptions) {
            options.push(<option value={course.trim().toLowerCase()}>{course}</option>);
        }
        return options;
    }

    // Create semester options in html
    function listSemesters(){
        const options = [];
        for (const semester of semesterOptions) {
            options.push(<option value={semester.trim().toLowerCase()}>{semester}</option>);
        }
        return options;
    }

    // Update course options according to the semester selected
    async function updateCourses(email, semester){
        try {
            const courses = await getCourseOptions(email, semester);
            setCourseOptions(courses);
        } catch (error) {
            setActionError(error.message);
        }
    }

    // Update semester options according to the course selected
    async function updateSemesters(email, course){
        try {
            const semesters = await getSemesterOptions(email, course);
            setSemesterOptions(semesters);
        } catch (error) {
            setActionError(error.message);
        }
    }

    async function handleCourseChange(course){
        setCourse(course);
        updateSemesters(email, course);
    }

    async function handleSemesterChange(semester){
        setSemester(semester);
        updateCourses(email, semester);
    }

    // API calls for likes and saves
    async function update(updated, kind) {
        try {
            if (kind === "like") {
                const response = await fetch('/api/like-and-save/like', {
                    method: 'POST',
                    
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    
                    body: JSON.stringify({
                        email: email,
                        note_id: updated.note_id
                    })
            })
                
                const result = await response.json();
                
                if (!response.ok) {
                    throw new Error(result.error);
                }

                setData(current =>
                    current.map(item =>
                        item.note_id === updated.note_id
                            ? {
                                ...item,
                                liked: result.liked
                            }
                            : item
                    )
                );
            }
            if (kind === "save") {
                const response = await fetch('/api/like-and-save/save', {
                    method: 'POST',
                    
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    
                    body: JSON.stringify({
                        email: email,
                        note_id: updated.note_id
                    })
                })

                const result = await response.json();
                
                if (!response.ok) {
                    throw new Error(result.error);
                }

                setData(current =>
                    current.map(item =>
                        item.note_id === updated.note_id
                            ? {
                                ...item,
                                saved: result.saved
                            }
                            : item
                    )
                );

                /* this code was for stopping displaying unsaved note,
                    I decided to delete it so that the user can regret an unsave action.

                if (!result.saved) {
                    setData(current =>
                        current.filter(item => item.note_id !== updated.note_id)
                    );
                }
                    
                */
            }
        } catch (error) {
        onReactionError(error);
        }
    }

    async function onReaction(updated, kind) {
        setActionError('');
        await update(updated, kind);
    }

    async function onReactionError(error) {
        setActionError(error.message);
    }

    const savedNotes = (data || [])
        .filter(note =>
            (course.toLowerCase() === "all courses" ||
                note.course_id.toLowerCase() === course.toLowerCase()) &&
            (semester.toLowerCase() === "all semesters" ||
                note.semester.toLowerCase() === semester.toLowerCase())
        )
        .sort((a, b) => {
        if (sort === "Most Recently Saved") {
            return Date.parse(b.save_time) - Date.parse(a.save_time);
        }

        if (sort === "Most Recently Published") {
            return Date.parse(b.publish_time) - Date.parse(a.publish_time);
        }

        return 0;
        });
    
    // TODO: page numbers and other formatting issues

    return(
        <div className='whole-page'>
            <NoteLayout>

            <div className='content'>
                <header>
                    <h1>Saved Notes</h1>
                    {data && (
                        <p role="status">
                            {savedNotes.length} {savedNotes.length === 1 ? 'note' : 'notes'} saved
                        </p>
                    )}
                </header>

                <div className='filters-and-notes'>
                <aside className="saved-notes-filters">
                    <h2>Filters</h2>

                    <div className='field'>
                    <label>Course</label>
                    <select name="course" value={course} onChange={(e) => {handleCourseChange(e.target.value);}}>
                        {listCourses()}
                    </select>
                    </div>
                    <div className='field'>
                    <label>Semester</label>
                    <select name="semester" value={semester} onChange={(e) => {handleSemesterChange(e.target.value);}}>
                        {listSemesters()}
                    </select>
                    </div>
                    <div className='field'>
                    <label>Sort By</label>
                    <select name="sort" value={sort} onChange={(e) => setSort(e.target.value)}>
                        <option value="Most Recently Saved">Most Recently Saved</option>
                        <option value="Most Recently Published">Most Recently Published</option>
                    </select>
                    </div>
                </aside>

                <section aria-label="display-notes" className="display-notes">
                    {actionError && <p role="alert">{actionError}</p>}

                    {savedNotes.length === 0 ? (
                        <div className="status">
                            <h2>No saved notes found</h2>
                        </div>
                    ) : (
                        <div className='grid'>
                            {savedNotes.map(note => {
                                const detail = '/note-page?id=' + encodeURIComponent(note.note_id);
                                return (
                                    <article className="card" key={note.note_id}>
                                        <Link to={detail} className="card-link">
                                            <div className="thumb">
                                                {note.previewUrl
                                                    ? <img src={note.previewUrl} alt="" />
                                                    : <span>PDF</span> // TODO: make individual note page and fix thumbnail
                                                }
                                            </div>

                                            <div className="card-body">
                                                <p className="course">
                                                    {note.course_id} · {note.semester}
                                                </p>

                                                <h2>{note.title}</h2>

                                                <p className="meta">
                                                    {note.publisher_fname} {note.publisher_lname} · {dateLabel(note.publish_time)}
                                                </p>
                                            </div>
                                        </Link>

                                        <div className="card-actions">
                                            <button
                                                    className="action compact"
                                                    onClick={() => update(note, 'like')}
                                                    title="Like note"
                                                >
                                                <Icon name="heart" filled={Boolean(note.liked)} />
                                                </button>

                                            <Link
                                                to={detail + '#comments'}
                                                className="action compact"
                                                aria-label={'Comments on ' + note.title /* TODO: implement comments */}
                                            >
                                                <Icon name="comment" />
                                            </Link>

                                            <button
                                                className="action compact"
                                                onClick={() => update(note, 'save')}
                                                title="Save note"
                                            >
                                            <Icon name="star" filled={Boolean(note.saved)} />
                                            </button>
                                        </div>
                                    </article>
                                );
                            })}
                            </div>
                        )}
                </section>
                </div>
            </div>

            </NoteLayout>
        </div>
        
    );
}

export default SavedNotes;