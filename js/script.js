document.addEventListener('DOMContentLoaded', () => {
    const addSubjectBtn = document.getElementById('add-subject');
    const subjectNameInput = document.getElementById('subject-name');
    const attendedDaysInput = document.getElementById('attended-days');
    const missedDaysInput = document.getElementById('missed-days');
    const holidayDaysInput = document.getElementById('holiday-days');
    const attendanceTableBody = document.querySelector('#attendance-table tbody');
    const overallPercentageSpan = document.getElementById('overall-percentage');
    const exportBtn = document.getElementById('export-data');
    const importFile = document.getElementById('import-file');
    const timetableGrid = document.getElementById('timetable-grid');
    const timetableControls = document.getElementById('timetable-controls');
    const modal = document.getElementById('attendance-modal');
    const modalDate = document.getElementById('modal-date');
    const modalSubjectsContainer = document.getElementById('modal-subjects');
    const modalCloseBtn = document.getElementById('modal-close-btn');
    const clearDayBtn = document.getElementById('clear-day-btn');
    const calendarBodyContainer = document.getElementById('calendar-body-container');
    const calendarMonthYear = document.getElementById('calendar-month-year');
    const prevMonthBtn = document.getElementById('prev-month-btn');
    const nextMonthBtn = document.getElementById('next-month-btn');
    const calendarWeekdaysContainer = document.getElementById('calendar-weekdays');

    let subjects = [];
    let timetable = {
        "Sunday": [], "Monday": [], "Tuesday": [], "Wednesday": [], "Thursday": [], "Friday": [], "Saturday": []
    };
    let dailyRecords = {}; // New: To store attendance for each day
    let currentDisplayDate = new Date();
    let currentlyOpenDate = null; // New: To track the date in the modal

    const getDateKey = (date) => {
        // Returns date in YYYY-MM-DD format
        const year = date.getFullYear();
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const day = date.getDate().toString().padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    const loadData = () => {
        const data = JSON.parse(localStorage.getItem('attendanceAppData'));
        if (data) {
            subjects = data.subjects || [];
            timetable = data.timetable || { "Sunday": [], "Monday": [], "Tuesday": [], "Wednesday": [], "Thursday": [], "Friday": [], "Saturday": [] };
            dailyRecords = data.dailyRecords || {};
        }
    };

    const saveData = () => {
        const data = { subjects, timetable, dailyRecords };
        localStorage.setItem('attendanceAppData', JSON.stringify(data));
    };

    const renderOverallPercentage = () => {
        const totalAttended = subjects.reduce((sum, subject) => sum + subject.attended, 0);
        const totalMissed = subjects.reduce((sum, subject) => sum + subject.missed, 0);
        const totalClasses = totalAttended + totalMissed;
        const overallPercentage = totalClasses > 0 ? ((totalAttended / totalClasses) * 100).toFixed(2) : 0;

        overallPercentageSpan.textContent = `${overallPercentage}%`;
        
        if (overallPercentage < 75.00) {
            overallPercentageSpan.classList.add('below-target');
        } else {
            overallPercentageSpan.classList.remove('below-target');
        }
    };

    const renderSubjects = () => {
        attendanceTableBody.innerHTML = '';
        if (subjects.length === 0) {
            attendanceTableBody.innerHTML = '<tr><td colspan="8" style="text-align:center;">No subjects added yet.</td></tr>';
            renderOverallPercentage();
            return;
        }

        subjects.forEach((subject, index) => {
            const totalClasses = subject.attended + subject.missed;
            const attendancePercentage = totalClasses > 0 ? ((subject.attended / totalClasses) * 100).toFixed(2) : 0;
            
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${subject.name}</td>
                <td>${subject.attended}</td>
                <td>${subject.missed}</td>
                <td>${subject.holidays}</td>
                <td>${totalClasses}</td>
                <td>${attendancePercentage}%</td>
                <td>
                    <button class="action-btn attended-btn" data-index="${index}">Attended</button>
                    <button class="action-btn missed-btn" data-index="${index}">Missed</button>
                    <button class="action-btn holiday-btn" data-index="${index}">Holiday</button>
                </td>
                <td>
                    <button class="action-btn edit-btn" data-index="${index}">Edit</button>
                    <button class="action-btn remove-btn" data-index="${index}">Remove</button>
                </td>
            `;
            attendanceTableBody.appendChild(row);
        });
        renderOverallPercentage();
    };

    const addSubject = () => {
        const name = subjectNameInput.value.trim();
        const attended = parseInt(attendedDaysInput.value) || 0;
        const missed = parseInt(missedDaysInput.value) || 0;
        const holidays = parseInt(holidayDaysInput.value) || 0;

        if (name === '') {
            alert('Please enter a subject name.');
            return;
        }

        subjects.push({ name, attended, missed, holidays });
        
        subjectNameInput.value = '';
        attendedDaysInput.value = '';
        missedDaysInput.value = '';
        holidayDaysInput.value = '';

        saveData(); // Corrected to use the new save function
        renderSubjects();
        renderTimetable(); // Re-render timetable to include the new subject in dropdowns
    };

    const handleTableClick = (e) => {
        const index = e.target.dataset.index;
        if (index === undefined) return;

        const target = e.target;

        if (target.classList.contains('attended-btn')) {
            subjects[index].attended++;
        } else if (target.classList.contains('missed-btn')) {
            subjects[index].missed++;
        } else if (target.classList.contains('holiday-btn')) {
            subjects[index].holidays++;
        } else if (target.classList.contains('remove-btn')) {
            if (confirm(`Are you sure you want to remove ${subjects[index].name}?`)) {
                subjects.splice(index, 1);
            }
        } else if (target.classList.contains('edit-btn')) {
            handleEdit(target, index);
            return; 
        } else if (target.classList.contains('save-btn')) {
            handleSave(target, index);
        }
        
        saveData(); // Corrected to use the new save function
        renderSubjects();
        renderTimetable(); // Re-render timetable in case a subject name changed
    };

    const handleEdit = (editButton, index) => {
        const row = editButton.closest('tr');
        const subject = subjects[index];

        row.cells[0].innerHTML = `<input type="text" value="${subject.name}">`;
        row.cells[1].innerHTML = `<input type="number" value="${subject.attended}" min="0">`;
        row.cells[2].innerHTML = `<input type="number" value="${subject.missed}" min="0">`;
        row.cells[3].innerHTML = `<input type="number" value="${subject.holidays}" min="0">`;

        editButton.textContent = 'Save';
        editButton.classList.remove('edit-btn');
        editButton.classList.add('save-btn');
    };

    const handleSave = (saveButton, index) => {
        const row = saveButton.closest('tr');
        
        const newName = row.cells[0].querySelector('input').value.trim();
        const newAttended = parseInt(row.cells[1].querySelector('input').value) || 0;
        const newMissed = parseInt(row.cells[2].querySelector('input').value) || 0;
        const newHolidays = parseInt(row.cells[3].querySelector('input').value) || 0;

        if (newName === '') {
            alert('Subject name cannot be empty.');
            renderSubjects();
            return;
        }

        subjects[index] = {
            name: newName,
            attended: newAttended,
            missed: newMissed,
            holidays: newHolidays
        };
    };

    const exportData = () => {
        const data = { subjects, timetable };
        if (subjects.length === 0 && Object.values(timetable).every(arr => arr.length === 0)) {
            alert("No data to export.");
            return;
        }
        const dataStr = JSON.stringify(data, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'attendance-data.json';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const importData = (event) => {
        const file = event.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const importedData = JSON.parse(e.target.result);
                if (importedData && typeof importedData === 'object') {
                    if (confirm("This will overwrite your current data. Are you sure you want to proceed?")) {
                        subjects = importedData.subjects || [];
                        timetable = importedData.timetable || { "Sunday": [], "Monday": [], "Tuesday": [], "Wednesday": [], "Thursday": [], "Friday": [], "Saturday": [] };
                        dailyRecords = importedData.dailyRecords || {};
                        saveData();
                        renderSubjects();
                        renderTimetable();
                        renderCalendar();
                        alert("Data imported successfully!");
                    }
                } else {
                    alert("Invalid file format.");
                }
            } catch (error) {
                alert("Error reading or parsing the file.");
            }
            event.target.value = null;
        };
        reader.readAsText(file);
    };

    const renderTimetable = () => {
        timetableControls.innerHTML = '';
        timetableGrid.innerHTML = '';
        const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

        // 1. Render Controls
        let subjectOptions = subjects.map(s => `<option value="${s.name}">${s.name}</option>`).join('');
        if (subjects.length === 0) {
            subjectOptions = '<option value="">Add subjects first</option>';
        }

        const controlsHTML = `
            <div class="timetable-control-group">
                <label for="timetable-day-select">Day</label>
                <select id="timetable-day-select">
                    ${daysOfWeek.map(day => `<option value="${day}">${day}</option>`).join('')}
                </select>
            </div>
            <div class="timetable-control-group">
                <label for="timetable-subject-select">Subject</label>
                <select id="timetable-subject-select" ${subjects.length === 0 ? 'disabled' : ''}>
                    ${subjectOptions}
                </select>
            </div>
            <div class="timetable-control-group" style="justify-content: flex-end;">
                 <button id="add-to-timetable-btn" class="action-btn" ${subjects.length === 0 ? 'disabled' : ''}>Add to Timetable</button>
            </div>
        `;
        timetableControls.innerHTML = controlsHTML;

        // 2. Render Grid
        const maxPeriods = Math.max(0, ...Object.values(timetable).map(day => day.length));
        let tableHTML = '<table><thead><tr><th>Period</th>';
        daysOfWeek.forEach(day => tableHTML += `<th>${day.substring(0, 3)}</th>`);
        tableHTML += '</tr></thead><tbody>';

        for (let i = 0; i < maxPeriods; i++) {
            tableHTML += `<tr><th>P${i + 1}</th>`;
            daysOfWeek.forEach(day => {
                const subject = timetable[day]?.[i];
                if (subject) {
                    tableHTML += `<td class="timetable-subject-cell">${subject}<button class="remove-from-day-btn" data-day="${day}" data-index="${i}">&times;</button></td>`;
                } else {
                    tableHTML += '<td></td>';
                }
            });
            tableHTML += '</tr>';
        }

        tableHTML += '</tbody></table>';
        timetableGrid.innerHTML = tableHTML;
    };

    const handleTimetableInteraction = (e) => {
        const target = e.target;

        // Handle adding from the new controls
        if (target.id === 'add-to-timetable-btn') {
            const daySelect = document.getElementById('timetable-day-select');
            const subjectSelect = document.getElementById('timetable-subject-select');
            const day = daySelect.value;
            const subjectName = subjectSelect.value;

            if (subjectName) {
                if (!timetable[day]) timetable[day] = [];
                timetable[day].push(subjectName);
                saveData();
                renderTimetable();
            }
        }

        // Handle removing from the grid cells
        if (target.classList.contains('remove-from-day-btn')) {
            const day = target.dataset.day;
            const index = parseInt(target.dataset.index, 10);
            if (timetable[day] && timetable[day][index] !== undefined) {
                timetable[day].splice(index, 1);
                saveData();
                renderTimetable();
            }
        }
    };

    const renderCalendar = () => {
        const year = currentDisplayDate.getFullYear();
        const month = currentDisplayDate.getMonth();

        calendarMonthYear.textContent = `${currentDisplayDate.toLocaleString('default', { month: 'long' })} ${year}`;
        calendarBodyContainer.innerHTML = '';
        calendarWeekdaysContainer.innerHTML = '';

        const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        daysOfWeek.forEach(day => {
            calendarWeekdaysContainer.innerHTML += `<div>${day}</div>`;
        });

        const firstDayOfMonth = new Date(year, month, 1);
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const lastDayOfPrevMonth = new Date(year, month, 0).getDate();
        
        const startingDayIndex = firstDayOfMonth.getDay();

        for (let i = startingDayIndex; i > 0; i--) {
            const day = lastDayOfPrevMonth - i + 1;
            calendarBodyContainer.innerHTML += `<div class="calendar-day not-current-month">${day}</div>`;
        }

        const today = new Date();
        for (let i = 1; i <= daysInMonth; i++) {
            const dayCell = document.createElement('div');
            dayCell.className = 'calendar-day';
            dayCell.textContent = i;
            const thisDate = new Date(year, month, i);
            const dateKey = getDateKey(thisDate);
            
            // Add status class if record exists
            const dayRecord = dailyRecords[dateKey];
            if (dayRecord) {
                const dayOfWeek = thisDate.toLocaleDateString('en-US', { weekday: 'long' });
                const scheduledClasses = timetable[dayOfWeek] || [];
                if (scheduledClasses.length > 0) {
                    const attendedCount = Object.values(dayRecord).filter(status => status === 'attended').length;
                    const missedCount = Object.values(dayRecord).filter(status => status === 'missed').length;

                    if (attendedCount === scheduledClasses.length) {
                        dayCell.classList.add('day-present'); // All attended
                    } else if (missedCount === scheduledClasses.length) {
                        dayCell.classList.add('day-absent'); // All missed
                    } else if (attendedCount > 0 || missedCount > 0) {
                        dayCell.classList.add('day-partial'); // Mix of attended/missed/unmarked
                    }
                }
            }

            dayCell.dataset.day = i;
            dayCell.dataset.month = month;
            dayCell.dataset.year = year;
            if (i === today.getDate() && month === today.getMonth() && year === today.getFullYear()) {
                dayCell.classList.add('today');
            }
            calendarBodyContainer.appendChild(dayCell);
        }

        // Add days from next month
        const totalCells = startingDayIndex + daysInMonth;
        const remainingCells = (7 - (totalCells % 7)) % 7;
        for (let i = 1; i <= remainingCells; i++) {
            calendarBodyContainer.innerHTML += `<div class="calendar-day not-current-month">${i}</div>`;
        }
    };

    const openAttendanceModal = (day, month, year) => {
        currentlyOpenDate = new Date(year, month, day); // Set current date for the modal
        const dayOfWeek = currentlyOpenDate.toLocaleDateString('en-US', { weekday: 'long' });
        const subjectsForDay = timetable[dayOfWeek] || [];
        const dateKey = getDateKey(currentlyOpenDate);
        const dayRecord = dailyRecords[dateKey] || {};

        modalDate.textContent = `Mark Attendance for ${dayOfWeek}, ${currentlyOpenDate.toLocaleDateString()}`;
        modalSubjectsContainer.innerHTML = '';

        if (subjectsForDay.length === 0) {
            modalSubjectsContainer.innerHTML = '<p>No subjects scheduled for this day.</p>';
        } else {
            subjectsForDay.forEach((subjectName, index) => {
                const subjectItem = document.createElement('div');
                subjectItem.className = 'subject-item';
                const status = dayRecord[subjectName + `_${index}`]; // Use unique key for each class
                
                subjectItem.innerHTML = `
                    <span class="subject-name">${subjectName}</span>
                    <div class="attendance-options">
                        <button class="action-btn attended-btn" data-subject="${subjectName}" data-key="${subjectName + `_${index}`}" ${status ? 'disabled' : ''}>Attended</button>
                        <button class="action-btn missed-btn" data-subject="${subjectName}" data-key="${subjectName + `_${index}`}" ${status ? 'disabled' : ''}>Missed</button>
                        <button class="action-btn holiday-btn" data-subject="${subjectName}" data-key="${subjectName + `_${index}`}" ${status ? 'disabled' : ''}>Holiday</button>
                    </div>
                `;
                modalSubjectsContainer.appendChild(subjectItem);

                // Highlight the already marked status
                if (status) {
                    const chosenButton = subjectItem.querySelector(`.${status}-btn`);
                    if (chosenButton) {
                        chosenButton.style.backgroundColor = '#2a9d8f';
                    }
                }
            });
        }
        modal.style.display = 'flex';
    };

    const handleModalAttendance = (e) => {
        const target = e.target;
        const subjectKey = target.dataset.key;
        if (!subjectKey) return;

        const subjectName = target.dataset.subject;
        const subjectIndex = subjects.findIndex(s => s.name === subjectName);
        const dateKey = getDateKey(currentlyOpenDate);

        if (subjectIndex !== -1) {
            let status = '';
            if (target.classList.contains('attended-btn')) {
                subjects[subjectIndex].attended++;
                status = 'attended';
            } else if (target.classList.contains('missed-btn')) {
                subjects[subjectIndex].missed++;
                status = 'missed';
            } else if (target.classList.contains('holiday-btn')) {
                subjects[subjectIndex].holidays++;
                status = 'holiday';
            }

            // Create or update the daily record
            if (!dailyRecords[dateKey]) {
                dailyRecords[dateKey] = {};
            }
            dailyRecords[dateKey][subjectKey] = status;

            saveData();
            renderSubjects();
            renderCalendar(); // Re-render calendar to show new color

            // Disable buttons for this item in the modal
            const optionsDiv = target.parentElement;
            Array.from(optionsDiv.children).forEach(button => button.disabled = true);
            target.style.backgroundColor = '#2a9d8f';
        }
    };

    const handleClearDay = () => {
        if (!currentlyOpenDate) return;

        const dateKey = getDateKey(currentlyOpenDate);
        const dayRecord = dailyRecords[dateKey];

        if (!dayRecord) {
            alert("No attendance has been marked for this day.");
            return;
        }

        if (confirm("Are you sure you want to clear all attendance records for this day? This action cannot be undone.")) {
            // Loop through each marked class for the day to undo the counts
            for (const subjectKey in dayRecord) {
                const status = dayRecord[subjectKey];
                const subjectName = subjectKey.substring(0, subjectKey.lastIndexOf('_'));
                const subjectIndex = subjects.findIndex(s => s.name === subjectName);

                if (subjectIndex !== -1) {
                    // Decrement the counter based on the recorded status
                    if (status === 'attended' && subjects[subjectIndex].attended > 0) {
                        subjects[subjectIndex].attended--;
                    } else if (status === 'missed' && subjects[subjectIndex].missed > 0) {
                        subjects[subjectIndex].missed--;
                    } else if (status === 'holiday' && subjects[subjectIndex].holidays > 0) {
                        subjects[subjectIndex].holidays--;
                    }
                }
            }

            // Delete the record for the day
            delete dailyRecords[dateKey];

            // Save and re-render everything
            saveData();
            renderSubjects();
            renderCalendar();

            // Close the modal
            modal.style.display = 'none';
        }
    };

    // --- Initial Setup ---
    loadData();
    renderSubjects();
    renderTimetable();
    renderCalendar();

    // --- Event Listeners ---
    addSubjectBtn.addEventListener('click', addSubject);
    attendanceTableBody.addEventListener('click', handleTableClick);
    exportBtn.addEventListener('click', exportData);
    importFile.addEventListener('change', importData);
    // Listen on the parent containers for timetable interactions
    timetableControls.addEventListener('click', handleTimetableInteraction);

    prevMonthBtn.addEventListener('click', () => {
        currentDisplayDate.setMonth(currentDisplayDate.getMonth() - 1);
        renderCalendar();
    });

    nextMonthBtn.addEventListener('click', () => {
        currentDisplayDate.setMonth(currentDisplayDate.getMonth() + 1);
        renderCalendar();
    });

    calendarBodyContainer.addEventListener('click', (e) => {
        if (e.target.classList.contains('calendar-day') && !e.target.classList.contains('not-current-month')) {
            const { day, month, year } = e.target.dataset;
            openAttendanceModal(parseInt(day), parseInt(month), parseInt(year));
        }
    });
    modalCloseBtn.addEventListener('click', () => modal.style.display = 'none');
    modalSubjectsContainer.addEventListener('click', handleModalAttendance);
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.style.display = 'none';
        }
    });
});