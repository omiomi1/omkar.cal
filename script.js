document.addEventListener('DOMContentLoaded', () => {
    const calendarGrid = document.getElementById('calendarGrid');
    const currentMonthYear = document.getElementById('currentMonthYear');
    const prevMonthBtn = document.getElementById('prevMonth');
    const nextMonthBtn = document.getElementById('nextMonth');

    const eventModal = document.getElementById('eventModal');
    const modalTitle = document.getElementById('modalTitle');
    const eventForm = document.getElementById('eventForm');
    const eventIdInput = document.getElementById('eventId');
    const eventTitleInput = document.getElementById('eventTitle');
    const eventDateInput = document.getElementById('eventDate');
    const eventStartTimeInput = document.getElementById('eventStartTime');
    const eventEndTimeInput = document.getElementById('eventEndTime');
    const eventDescriptionInput = document.getElementById('eventDescription');
    const eventColorInput = document.getElementById('eventColor');
    const deleteEventBtn = document.getElementById('deleteEventBtn');
    const closeModalBtn = document.getElementById('closeModalBtn');
    const closeModalXBtn = document.getElementById('closeModalXBtn');

    let currentDate = new Date(); // Represents the month/year currently displayed
    let events = JSON.parse(localStorage.getItem('calendarEvents')) || []; // Load events from local storage

    // Helper to format date to YYYY-MM-DD (e.g., for input type="date")
    const formatDate = (date) => date.toISOString().split('T')[0];

    // Helper to format time to HH:MM (e.g., for input type="time")
    const formatTime = (date) => {
        const hours = date.getHours().toString().padStart(2, '0');
        const minutes = date.getMinutes().toString().padStart(2, '0');
        return `${hours}:${minutes}`;
    };

    // Render the calendar grid and events
    function renderCalendar() {
        calendarGrid.innerHTML = ''; // Clear previous grid
        currentMonthYear.textContent = currentDate.toLocaleString('en-US', { month: 'long', year: 'numeric' });

        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();

        const firstDayOfMonth = new Date(year, month, 1);
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const firstDayOfWeek = firstDayOfMonth.getDay(); // 0 for Sunday, 1 for Monday, etc.

        const today = new Date();
        const todayStr = formatDate(today);

        // Add empty cells for the days before the 1st of the month
        for (let i = 0; i < firstDayOfWeek; i++) {
            const emptyDay = document.createElement('div');
            emptyDay.classList.add('empty-day', 'p-2', 'sm:p-4', 'border-r', 'border-b', 'border-gray-200');
            calendarGrid.appendChild(emptyDay);
        }

        // Add cells for each day of the month
        for (let day = 1; day <= daysInMonth; day++) {
            const dayCell = document.createElement('div');
            dayCell.classList.add(
                'relative', 'p-2', 'sm:p-4', 'group', 'flex', 'flex-col', 'items-start',
                'border-r', 'border-b', 'border-gray-200'
            );
            dayCell.dataset.date = formatDate(new Date(year, month, day));
            dayCell.setAttribute('aria-label', `Date ${day} ${currentDate.toLocaleString('en-US', { month: 'long' })}`);


            const dateNumber = document.createElement('span');
            dateNumber.classList.add('date-number', 'font-medium', 'align-self-end', 'px-2', 'py-1', 'rounded-full', 'mb-1');
            dateNumber.textContent = day;
            dayCell.appendChild(dateNumber);

            // Highlight current day if it's the actual current day
            if (dayCell.dataset.date === todayStr &&
                year === today.getFullYear() &&
                month === today.getMonth()) {
                dayCell.classList.add('current-day');
            }

            // Events container with scrollbar
            const dayEventsContainer = document.createElement('div');
            dayEventsContainer.classList.add('day-events', 'w-full');
            dayCell.appendChild(dayEventsContainer);

            // Add events for this day
            const eventsForDay = events.filter(event => event.date === dayCell.dataset.date);
            eventsForDay.sort((a, b) => {
                // Sort by start time for consistent display
                const timeA = a.startTime || '00:00';
                const timeB = b.startTime || '00:00';
                return timeA.localeCompare(timeB);
            }).forEach(event => {
                const eventEl = document.createElement('div');
                eventEl.classList.add(
                    'event', `color-${event.color}`,
                    'px-1.5', 'py-0.5', 'text-xs', 'rounded', 'overflow-hidden',
                    'whitespace-nowrap', 'text-ellipsis', 'mt-0.5'
                );
                eventEl.textContent = `${event.startTime ? event.startTime + ' - ' : ''}${event.title}`;
                eventEl.dataset.eventId = event.id;
                eventEl.setAttribute('role', 'button');
                eventEl.setAttribute('tabindex', '0'); // Make events focusable
                eventEl.setAttribute('aria-label', `Event: ${event.title} at ${event.startTime}`);

                eventEl.addEventListener('click', (e) => {
                    e.stopPropagation(); // Prevent opening new event modal when clicking an existing event
                    openEventModal(event.id);
                });
                eventEl.addEventListener('keypress', (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.stopPropagation();
                        openEventModal(event.id);
                    }
                });
                dayEventsContainer.appendChild(eventEl);
            });

            // Add event listener to open modal when clicking on a day (not an event)
            dayCell.addEventListener('click', () => {
                const selectedDate = dayCell.dataset.date;
                openEventModal(null, selectedDate); // Open for new event on this date
            });
            dayCell.addEventListener('keypress', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    const selectedDate = dayCell.dataset.date;
                    openEventModal(null, selectedDate);
                }
            });

            calendarGrid.appendChild(dayCell);
        }
    }

    // Open/Close Modal Functions
    function openEventModal(eventId = null, selectedDate = null) {
        eventForm.reset(); // Clear previous form data
        eventIdInput.value = '';
        deleteEventBtn.classList.add('hidden'); // Hide delete button by default
        modalTitle.textContent = 'Add Event';

        if (eventId) {
            // Editing existing event
            const event = events.find(e => e.id === eventId);
            if (event) {
                modalTitle.textContent = 'Edit Event';
                eventIdInput.value = event.id;
                eventTitleInput.value = event.title;
                eventDateInput.value = event.date;
                eventStartTimeInput.value = event.startTime;
                eventEndTimeInput.value = event.endTime;
                eventDescriptionInput.value = event.description;
                eventColorInput.value = event.color;
                deleteEventBtn.classList.remove('hidden'); // Show delete button for existing event
            }
        } else if (selectedDate) {
            // Adding new event for a specific date
            eventDateInput.value = selectedDate;
            const now = new Date();
            eventStartTimeInput.value = formatTime(now);
            now.setHours(now.getHours() + 1); // Default end time 1 hour later
            eventEndTimeInput.value = formatTime(now);
        } else {
            // Adding new event for today's date
            const now = new Date();
            eventDateInput.value = formatDate(now);
            eventStartTimeInput.value = formatTime(now);
            now.setHours(now.getHours() + 1);
            eventEndTimeInput.value = formatTime(now);
        }

        eventModal.classList.add('active'); // Add active class to show with transition
        eventTitleInput.focus(); // Focus on the first input for accessibility
    }

    function closeEventModal() {
        eventModal.classList.remove('active'); // Remove active class to hide with transition
    }

    // Save events to Local Storage
    function saveEvents() {
        localStorage.setItem('calendarEvents', JSON.stringify(events));
    }

    // Event Form Submission
    eventForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const id = eventIdInput.value || Date.now().toString(); // Use existing ID or generate new unique ID
        const title = eventTitleInput.value.trim();
        const date = eventDateInput.value;
        const startTime = eventStartTimeInput.value;
        const endTime = eventEndTimeInput.value;
        const description = eventDescriptionInput.value.trim();
        const color = eventColorInput.value;

        if (!title || !date) {
            alert('Title and Date are required!');
            return;
        }
        
        // Basic time validation: End time should not be before start time if both are provided
        if (startTime && endTime && startTime > endTime) {
            alert('End time cannot be before start time.');
            return;
        }


        const newEvent = { id, title, date, startTime, endTime, description, color };

        if (eventIdInput.value) {
            // Edit existing event
            events = events.map(event => (event.id === id ? newEvent : event));
        } else {
            // Add new event
            events.push(newEvent);
        }

        saveEvents();
        renderCalendar(); // Re-render calendar to show new/updated event
        closeEventModal();
    });

    // Delete Event
    deleteEventBtn.addEventListener('click', () => {
        if (confirm('Are you sure you want to delete this event?')) {
            events = events.filter(event => event.id !== eventIdInput.value);
            saveEvents();
            renderCalendar();
            closeEventModal();
        }
    });

    // Close Modal Listeners
    closeModalBtn.addEventListener('click', closeEventModal);
    closeModalXBtn.addEventListener('click', closeEventModal);
    eventModal.addEventListener('click', (e) => {
        if (e.target === eventModal) { // Close when clicking outside the modal content
            closeEventModal();
        }
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && eventModal.classList.contains('active')) {
            closeEventModal();
        }
    });


    // Navigation Buttons
    prevMonthBtn.addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() - 1);
        renderCalendar();
    });

    nextMonthBtn.addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() + 1);
        renderCalendar();
    });

    // Initial render of the calendar when the page loads
    renderCalendar();
});