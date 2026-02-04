// Main application
class StudyApp {
    constructor() {
        // Initialize basic properties
        this.quizStarted = false;
        this.score = 0;
        this.currentQuestionIndex = 0;
        this.currentExam = null;
        this.timerInterval = null;
        this.examStartTime = null;
        
        // Initialize UI elements
        this.initializeUI();
        
        // Initialize data
        this.initializeData();
        
        // Set up event listeners
        this.setupEventListeners();
    }
    
    initializeUI() {
        // DOM Elements
        this.materialsBtn = document.getElementById('materialsBtn');
        this.pastMaterialsBtn = document.getElementById('pastMaterialsBtn');
        this.startMockTestBtn = document.getElementById('startMockTestBtn');
        
        this.sections = {
            welcome: document.getElementById('welcome'),
            mockTest: document.getElementById('mockTestSection'),
            materials: document.getElementById('materialsSection'),
            pastMaterials: document.getElementById('pastMaterialsSection')
        };
        // Reference to the mock test nav button
        this.mockTestBtn = document.getElementById('mockTestBtn');
        
        this.quizContainer = document.getElementById('quizContainer');
        this.materialsList = document.getElementById('materialsList');
        this.pastMaterialsList = document.getElementById('pastMaterialsList');

        
        // Initialize past exams as an empty object
        this.pastExams = {};

        // --- Stylish nav: prepare indicator and button list ---
        this.nav = document.querySelector('header nav');
        this.navButtons = this.nav ? Array.from(this.nav.querySelectorAll('button')) : [];

        if (this.nav && this.navButtons.length) {
            // Set initial indicator position based on existing .active or first button
            const initial = this.nav.querySelector('button.active') || this.navButtons[0];
            this.setActiveNavButton(initial);

            // Clicking a nav button should move the indicator (additional to existing listeners)
            this.navButtons.forEach(btn => {
                btn.addEventListener('click', (e) => {
                    this.setActiveNavButton(e.currentTarget);
                });
            });

            // Reposition on resize to keep indicator aligned
            window.addEventListener('resize', () => {
                const active = this.nav.querySelector('button.active') || this.navButtons[0];
                this.setActiveNavButton(active);
            });
        }

        // Theme toggle: find the button and initialize theme
        this.themeToggle = document.getElementById('themeToggle');

        // Load saved preference ("light" or "dark"); default to system preference
        const savedTheme = localStorage.getItem('theme');
        const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        const initial = savedTheme ? savedTheme : (prefersDark ? 'dark' : 'light');
        this.applyTheme(initial);

        if (this.themeToggle) {
            this.themeToggle.addEventListener('click', () => {
                const isDark = document.body.classList.contains('dark-mode');
                const next = isDark ? 'light' : 'dark';
                this.applyTheme(next);
                localStorage.setItem('theme', next);
            });
        }
    }

    // Move the soft indicator and set active styling for a nav button
    setActiveNavButton(btn) {
        if (!btn || !this.nav) return;
        // Remove active from others
        this.navButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        // Compute left and width relative to nav
        const btnRect = btn.getBoundingClientRect();
        const navRect = this.nav.getBoundingClientRect();
        const left = (btnRect.left - navRect.left) + 'px';
        const width = btnRect.width + 'px';

        this.nav.style.setProperty('--indicator-left', left);
        this.nav.style.setProperty('--indicator-width', width);
    }

    // Apply theme (dark or light). Updates body class and toggle icon/label.
    applyTheme(theme) {
        if (theme === 'dark') {
            document.body.classList.add('dark-mode');
            if (this.themeToggle) {
                this.themeToggle.textContent = '☀️';
                this.themeToggle.setAttribute('aria-label', 'ライトモードに切替');
            }
        } else {
            document.body.classList.remove('dark-mode');
            if (this.themeToggle) {
                this.themeToggle.textContent = '🌙';
                this.themeToggle.setAttribute('aria-label', 'ダークモードに切替');
            }
        }
    }

    // Return a human label for a season (handles special cases)
    getSeasonLabel(year, season) {
        // Normalize year
        const y = (typeof year === 'number') ? year : parseInt(year, 10);

        // Special-case: for 2024's "fall" we show "6月" per request
        if (y === 2024 && season === 'fall') {
            return '6月';
        }
        
        // Special-case: for 2025's "summer" we show "6月" since it's a June exam
        if (y === 2025 && season === 'summer') {
            return '6月';
        }
        
        // Special-case: for 2025's "winter" we show "1月" since it's a January exam
        if (y === 2025 && season === 'winter') {
            return '1月';
        }
        
        // Special-case: for 2025's other seasons, show actual month
        if (y === 2025 && season === 'fall') {
            return '10月'; // Assuming fall is October
        }
        
        if (y === 2025 && season === 'spring') {
            return '4月'; // Assuming spring is April
        }

        const map = { spring: '春期', summer: '7月', fall: '秋期', winter: '12月' };
        return map[season] || season;
    }
    
    async initializeData() {
        try {
            // Load sample materials
            this.materials = [
                { name: '過去問題集', url: '#', description: '過去5年分の試験問題と解説' },
                { name: '模擬試験', url: '#', description: '本番形式の模擬問題' }
            ];
            
            // Load sample questions
            this.questions = [
                {
                    question: '2進数 1101 を10進数で表したものはどれか？',
                    options: ['11', '12', '13', '14'],
                    answer: 2,
                    explanation: '2^3 + 2^2 + 2^0 = 8 + 4 + 1 = 13'
                },
                {
                    question: 'OSI参照モデルの第4層はどれか？',
                    options: ['アプリケーション層', 'トランスポート層', 'ネットワーク層', 'データリンク層'],
                    answer: 1,
                    explanation: '第4層はトランスポート層で、エンドツーエンドの通信制御を行います。'
                }
            ];
            
            // Load exam data
            await this.loadExamData();
            
            // Update UI
            this.displayMaterials();
            if (this.pastMaterialsList) {
                this.updatePastExamsUI();
            }
            
        } catch (error) {
            console.error('Error initializing app data:', error);
        }
    }
    
    setupEventListeners() {
        // Navigation buttons
        if (this.materialsBtn) {
            this.materialsBtn.addEventListener('click', () => this.showSection('materials'));
        }
        // Mock test menu (moved to its own section)
        this.mockTestBtn = document.getElementById('mockTestBtn');
        if (this.mockTestBtn) {
            this.mockTestBtn.addEventListener('click', () => {
                this.showSection('mockTest');
                this.displayMockTestUI();
            });
        }
        if (this.pastMaterialsBtn) {
            this.pastMaterialsBtn.addEventListener('click', () => {
                this.showSection('pastMaterials');
                this.updatePastExamsUI();
            });
        }
        if (this.startMockTestBtn) {
            this.startMockTestBtn.addEventListener('click', () => this.startMockTest());
        }
    }

    async loadExamData() {
        try {
            const files = [
                './data/exams/2024_06.json',
                './data/exams/2024_07.json',
                './data/exams/2024_12.json',
                './data/exams/2025_01.json',
                './data/exams/2025_06.json',
                './data/exams/2025_07.json'
            ];

            const results = await Promise.allSettled(
                files.map(path => fetch(path).then(r => {
                    if (!r.ok) throw new Error(`HTTP ${r.status} for ${path}`);
                    return r.json();
                }))
            );

            results.forEach(res => {
                if (res.status !== 'fulfilled') {
                    console.warn('Skipping exam file due to load error:', res.reason);
                    return;
                }
                const examData = res.value;
                // Initialize containers
                if (!this.pastExams[examData.year]) {
                    this.pastExams[examData.year] = {};
                }
                if (!this.pastExams[examData.year][examData.season]) {
                    this.pastExams[examData.year][examData.season] = [];
                }
                this.pastExams[examData.year][examData.season].push(examData);
            });

            // Update UI when done
            this.updatePastExamsUI();
            if (this.sections.pastMaterials && !this.sections.pastMaterials.classList.contains('hidden')) {
                this.updatePastExamsUI();
            }
        } catch (error) {
            console.error('Failed to load exam data:', error);
        }
    }

    updatePastExamsUI() {
        if (!this.pastMaterialsList) return;
        
        // Clear the current content
        this.pastMaterialsList.innerHTML = '';

        // Global mock CTA removed per request
        // (No top-level mock button shown in past exams list)

        // Check if we have any exams
        if (!this.pastExams || Object.keys(this.pastExams).length === 0) {
            this.pastMaterialsList.innerHTML = '<p>過去問データはまだ追加されていません。</p>';
            return;
        }
        
        try {
            // Sort years in descending order
            const years = Object.keys(this.pastExams).sort((a, b) => b - a);
            
            years.forEach(year => {
                const yearItem = document.createElement('div');
                yearItem.className = 'exam-year';
                yearItem.textContent = `${year}年`;
                this.pastMaterialsList.appendChild(yearItem);
                
                const seasonList = document.createElement('div');
                seasonList.className = 'exam-seasons';
                
                // Get seasons for this year and sort them (spring -> summer -> fall -> winter)
                const seasons = Object.entries(this.pastExams[year] || {})
                    .sort(([a], [b]) => {
                        const order = { spring: 0, summer: 1, fall: 2, winter: 3 };
                        const va = a in order ? order[a] : 99;
                        const vb = b in order ? order[b] : 99;
                        return va - vb;
                    });
                
                seasons.forEach(([season, examOrArray]) => {
                    if (!examOrArray) return;

                    const seasonItem = document.createElement('div');
                    seasonItem.className = 'exam-season';

                    // If the stored value is an array, use the first exam as a representative
                    const examObj = Array.isArray(examOrArray) ? examOrArray[0] : examOrArray;

                    const seasonName = this.getSeasonLabel(year, season);
                    seasonItem.innerHTML = `
                        <h3>${year}年${seasonName} 基本情報技術者試験</h3>
                        <p>問題数: ${examObj.questionsCount || 0}問 / 試験時間: ${examObj.timeLimit || 0}分</p>
                        <button class="start-exam-btn" data-year="${year}" data-season="${season}">
                            試験を開始
                        </button>
                    `;

                    // Add event listener for the start exam button
                    const startBtn = seasonItem.querySelector('.start-exam-btn');
                    startBtn.addEventListener('click', () => this.startExam(year, season));

                    seasonList.appendChild(seasonItem);
                });
                
                this.pastMaterialsList.appendChild(seasonList);
            });

        } catch (error) {
            console.error('Error updating past exams UI:', error);
            this.pastMaterialsList.innerHTML = '<p>過去問データの読み込み中にエラーが発生しました。</p>';
        }
    }


    displayMockTestUI() {
        const section = this.sections.mockTest;
        if (!section) return;
        const poolCount = this.getAllPastQuestions().filter(q => Array.isArray(q.options) && q.options.length >= 2).length;
        const p = section.querySelector('p');
        if (p) p.textContent = `過去問からランダムに10問を抽出して模擬試験を行います。現在利用可能な問題数: ${poolCount}問。`;
        const startBtn = document.getElementById('startMockTestBtn');
        if (startBtn) {
            startBtn.onclick = () => {
                this.startMockTest();
            };
        }
        const backBtn = document.getElementById('mockBackBtn');
        if (backBtn) {
            backBtn.onclick = () => {
                this.showSection('pastMaterials');
                this.updatePastExamsUI();
            };
        }
    }


    startExam(year, season, index = 0) {
        try {
            let examEntry = this.pastExams[year]?.[season];
            if (!examEntry) {
                console.error('Exam not found:', { year, season });
                alert('指定された試験が見つかりませんでした。');
                return;
            }

            // If the season contains an array of exams, pick the requested index (default 0)
            const exam = Array.isArray(examEntry) ? examEntry[index] : examEntry;
            if (!exam) {
                console.error('Exam entry is empty for:', { year, season, index });
                alert('指定された試験が見つかりませんでした。');
                return;
            }

            if (!exam.questions || exam.questions.length === 0) {
                console.error('No questions found in exam:', exam);
                alert('試験問題が見つかりませんでした。');
                return;
            }
            
            console.log('Starting exam:', exam);
            
            // Store the current exam with initial state
            this.currentExam = {
                ...exam,
                currentQuestionIndex: 0,
                userAnswers: new Array(exam.questions.length).fill(null),
                startTime: new Date(),
                endTime: null,
                score: 0
            };
            
            // Show the quiz section
            this.showSection('mockTest');
            
            // Display the first question
            this.showCurrentQuestion();
            
            // Start the timer if it's not already running
            if (!this.timerInterval) {
                this.startTimer();
            }
            
        } catch (error) {
            console.error('Error starting exam:', error);
            alert('試験の開始中にエラーが発生しました: ' + error.message);
        }
    }


    init() {
        // Add event listeners
        this.materialsBtn.addEventListener('click', () => this.showSection('materials'));
        this.pastMaterialsBtn.addEventListener('click', () => {
            this.showSection('pastMaterials');
            this.updatePastExamsUI();
        });
        this.startMockTestBtn.addEventListener('click', () => this.startMockTest());
        
        // Initialize UI
        this.displayMaterials();
        this.displayPastExams();
        
        // Show welcome section by default
        this.showSection('welcome');
    }

    showSection(sectionName) {
        // Hide all sections
        Object.values(this.sections).forEach(section => {
            section.classList.add('hidden');
        });
        
        // Show the selected section
        if (this.sections[sectionName]) {
            this.sections[sectionName].classList.remove('hidden');
        }

        // Keep nav indicator in sync for programmatic changes
        try {
            const map = {
                welcome: null,
                mockTest: this.mockTestBtn,
                materials: this.materialsBtn,
                pastMaterials: this.pastMaterialsBtn
            };
            const btn = map[sectionName] || null;
            if (btn) this.setActiveNavButton(btn);
        } catch (e) {
            // ignore if nav not initialized yet
        }
        
        // Reset quiz state when leaving quiz section
        if (sectionName !== 'mockTest' && this.quizStarted) {
            this.resetQuiz();
        }
    }

    displayPastExams() {
        if (!this.pastMaterialsList) return;
        
        this.pastMaterialsList.innerHTML = `
            <div class="past-exam-section">
                <h3>2024年度 過去問</h3>
                <div class="exam-list" id="examList2024">
                    <!-- 2024 exams will be loaded here -->
                </div>
            </div>
            <div class="add-exam-section">
                <button id="addExamBtn" class="btn-secondary">+ 過去問を追加</button>
            </div>
        `;
        
        // Add event listener for add exam button
        document.getElementById('addExamBtn')?.addEventListener('click', () => {
            // You can add functionality to add new exams here
            alert('新しい過去問を追加する機能は準備中です。');
        });
        
        // Display 2024 exams
        const examList2024 = document.getElementById('examList2024');
        if (examList2024 && this.pastExams['2024']) {
            const exams = this.pastExams['2024'];
            
            Object.keys(exams).forEach(season => {
                const seasonName = this.getSeasonLabel(2024, season);
                const seasonExams = exams[season];
                
                const seasonHTML = `
                    <div class="season-section">
                        <h4>${seasonName} (${seasonExams[0].year})</h4>
                        <div class="exam-cards">
                            ${seasonExams.map(exam => `
                                <div class="exam-card" data-exam-id="${exam.id}">
                                    <div class="exam-header">
                                        <h5>${exam.question}</h5>
                                        ${exam.isNew ? '<span class="new-badge">New</span>' : ''}
                                    </div>
                                    <div class="exam-details">
                                        <span class="badge">${exam.questionsCount}問</span>
                                        <span class="badge">${exam.timeLimit}分</span>
                                    </div>
                                    <div class="exam-categories">
                                        ${exam.categories.map(cat => 
                                            `<span class="category-tag">${cat}</span>`
                                        ).join('')}
                                    </div>
                                    <button class="start-exam-btn" data-exam-id="${exam.id}">
                                        試験を開始
                                    </button>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                `;
                
                examList2024.insertAdjacentHTML('beforeend', seasonHTML);
            });
            
            // Event listeners are already added when creating the exam buttons
        }
    }
    
    findExamById(examId) {
        for (const year in this.pastExams) {
            for (const season in this.pastExams[year]) {
                const exam = this.pastExams[year][season];
                if (exam && exam.id === examId) {
                    return exam;
                }
            }
        }
        return null;
    }
    
    showCurrentQuestion() {
        if (!this.currentExam || !this.currentExam.questions) return;
        
        const question = this.currentExam.questions[this.currentExam.currentQuestionIndex];
        if (!question) return;
        
        const questionNumber = this.currentExam.currentQuestionIndex + 1;
        const totalQuestions = this.currentExam.questions.length;
        
        // Create question HTML
        const questionHTML = `
            <div class="exam-question-container">
                <div class="exam-header">
                    <h3>問題 ${questionNumber} (${questionNumber}/${totalQuestions})</h3>
                    <div class="exam-timer">残り時間: <span id="examTimer">--:--</span></div>
                </div>
                
                <div class="question-text">
                    ${question.image ? `<img src="${question.image}" alt="問題画像" style="max-width: 100%; height: auto; margin: 20px 0;">` : question.question}
                </div>
                
                <div class="question-options">
                    ${question.options.map((option, index) => {
                        const optionLetter = String.fromCharCode(65 + index); // A, B, C, D
                        return `
                            <div class="option">
                                <input type="radio" 
                                       name="answer" 
                                       id="option-${index}" 
                                       value="${index}"
                                       ${this.currentExam.userAnswers[this.currentExam.currentQuestionIndex] === index ? 'checked' : ''}>
                                <label for="option-${index}">
                                    <span class="option-letter">${optionLetter}.</span>
                                    <span class="option-text">${option}</span>
                                </label>
                            </div>`;
                    }).join('')}
                </div>
                
                <div class="question-navigation">
                    <button id="prevQuestion" class="nav-btn" ${this.currentExam.currentQuestionIndex === 0 ? 'disabled' : ''}>
                        前の問題
                    </button>
                    <button id="nextQuestion" class="nav-btn" ${this.currentExam.currentQuestionIndex === totalQuestions - 1 ? 'disabled' : ''}>
                        次の問題
                    </button>
                    <button id="submitExam" class="submit-btn">
                        試験を終了する
                    </button>
                </div>
                
                <div class="exam-progress">
                    <div class="progress-bar" style="width: ${(questionNumber / totalQuestions) * 100}%"></div>
                </div>
            </div>
        `;
        
        this.quizContainer.innerHTML = questionHTML;
        
        // Add event listeners for answer selection
        document.querySelectorAll('input[type="radio"]').forEach(radio => {
            radio.addEventListener('change', (e) => {
                const selectedOption = parseInt(e.target.value);
                this.currentExam.userAnswers[this.currentExam.currentQuestionIndex] = selectedOption;
            });
        });
        
        // Add event listeners for navigation
        const prevBtn = document.getElementById('prevQuestion');
        const nextBtn = document.getElementById('nextQuestion');
        const submitBtn = document.getElementById('submitExam');
        
        if (prevBtn) {
            prevBtn.addEventListener('click', () => {
                if (this.currentExam.currentQuestionIndex > 0) {
                    this.currentExam.currentQuestionIndex--;
                    this.showCurrentQuestion();
                }
            });
        }
        
        if (nextBtn) {
            nextBtn.addEventListener('click', () => {
                if (this.currentExam.currentQuestionIndex < this.currentExam.questions.length - 1) {
                    this.currentExam.currentQuestionIndex++;
                    this.showCurrentQuestion();
                }
            });
        }
        
        if (submitBtn) {
            submitBtn.addEventListener('click', () => {
                if (confirm('試験を終了しますか？')) {
                    this.finishExam();
                }
            });
        }
        
        // Start the timer if not already started
        if (!this.timerInterval) {
            this.startTimer();
        }
    }
    
    startTimer() {
        if (!this.currentExam || this.timerInterval) return;
        
        this.examStartTime = new Date();
        this.timerInterval = setInterval(() => this.updateTimer(), 1000);
    }
    
    updateTimer() {
        if (!this.currentExam) return;
        
        const now = new Date();
        const elapsed = Math.floor((now - this.examStartTime) / 1000); // in seconds
        const remaining = Math.max(0, (this.currentExam.timeLimit * 60) - elapsed);
        
        const hours = Math.floor(remaining / 3600);
        const minutes = Math.floor((remaining % 3600) / 60);
        const seconds = remaining % 60;
        
        const timerElement = document.getElementById('examTimer');
        if (timerElement) {
            if (hours > 0) {
                timerElement.textContent = `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
            } else {
                timerElement.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
            }
        }
        
        // Auto-submit if time's up
        if (remaining <= 0) {
            this.finishExam();
        }
    }
    
    stopTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }
    
    finishExam() {
        if (!this.currentExam) return;
        
        // Stop the timer
        this.stopTimer();
        
        // Calculate score
        let correctAnswers = 0;
        this.currentExam.questions.forEach((q, index) => {
            if (this.currentExam.userAnswers[index] === q.answer) {
                correctAnswers++;
            }
        });
        
        const score = Math.round((correctAnswers / this.currentExam.questions.length) * 100);
        const passed = score >= 60; // Assuming 60% is passing
        
        // Show results
        this.quizContainer.innerHTML = `
            <div class="exam-results">
                <h2>試験結果</h2>
                <div class="score-display ${passed ? 'passed' : 'failed'}">
                    <span class="score">${score}点</span>
                    <span class="result">${passed ? '合格' : '不合格'}</span>
                </div>
                <div class="score-details">
                    <p>正解数: ${correctAnswers} / ${this.currentExam.questions.length} 問</p>
                    <p>正答率: ${score}%</p>
                    <p>所要時間: ${this.formatTimeSpent()}</p>
                </div>
                <button id="backToExams" class="btn-primary">過去問一覧に戻る</button>
            </div>
        `;
        
        // Add event listener for back button
        document.getElementById('backToExams')?.addEventListener('click', () => {
            this.showSection('pastMaterials');
            this.updatePastExamsUI();
        });
    }
    
    formatTimeSpent() {
        if (!this.examStartTime) return '--:--';
        
        const endTime = new Date();
        const diff = Math.floor((endTime - this.examStartTime) / 1000); // in seconds
        const hours = Math.floor(diff / 3600);
        const minutes = Math.floor((diff % 3600) / 60);
        const seconds = diff % 60;
        
        if (hours > 0) {
            return `${hours}時間 ${minutes}分 ${seconds}秒`;
        } else if (minutes > 0) {
            return `${minutes}分 ${seconds}秒`;
        } else {
            return `${seconds}秒`;
        }
    }
    
    selectOption(event) {
        if (!this.currentExam) return;
        
        const selectedOption = parseInt(event.currentTarget.getAttribute('data-option'));
        const currentQuestion = this.currentExam.questions[this.currentExam.currentQuestionIndex];
        
        // Update user's answer
        this.currentExam.userAnswers[this.currentExam.currentQuestionIndex] = selectedOption;
        document.querySelectorAll('.option-btn').forEach(btn => {
            btn.classList.remove('selected');
        });
        event.currentTarget.classList.add('selected');
    }
    
    navigateQuestion(direction) {
        if (!this.currentExam) return;
        
        const newIndex = this.currentExam.currentQuestionIndex + direction;
        if (newIndex >= 0 && newIndex < this.currentExam.questions.length) {
            this.currentExam.currentQuestionIndex = newIndex;
            this.showCurrentQuestion();
        }
    }
    
    startTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
        }
        
        if (!this.currentExam) return;
        
        // Set the end time to the current time + exam time limit (in minutes)
        const endTime = new Date();
        endTime.setMinutes(endTime.getMinutes() + (this.currentExam.timeLimit || 150));
        
        // Update the timer immediately
        this.updateTimer(endTime);
        
        // Update the timer every second
        this.timerInterval = setInterval(() => {
            this.updateTimer(endTime);
        }, 1000);
    }
    
    updateTimer(endTime) {
        const now = new Date();
        const diff = endTime - now;
        
        // If time's up, finish the exam
        if (diff <= 0) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
            this.finishExam();
            return;
        }
        
        // Calculate minutes and seconds
        const minutes = Math.floor(diff / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);
        
        // Update the timer display
        const timerElement = document.getElementById('examTimer');
        if (timerElement) {
            timerElement.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        }
    }
    
    finishExam() {
        if (!this.currentExam) return;
        
        // Calculate score
        let correctAnswers = 0;
        this.currentExam.questions.forEach((question, index) => {
            if (this.currentExam.userAnswers[index] === question.answer) {
                correctAnswers++;
            }
        });
        
        const score = Math.round((correctAnswers / this.currentExam.questions.length) * 100);
        this.currentExam.endTime = new Date();
        
        // Show results
        this.quizContainer.innerHTML = `
            <div class="exam-results">
                <h2>試験終了</h2>
                <div class="score-display">
                    <div class="score-circle">
                        <span class="score-percent">${score}%</span>
                        <div class="score-text">正答率</div>
                    </div>
                    <div class="score-details">
                        <p>正解: ${correctAnswers} / ${this.currentExam.questions.length} 問</p>
                        <p>所要時間: ${this.formatTimeSpent()}</p>
                    </div>
                </div>
                <div class="exam-actions">
                    <button id="reviewExam" class="btn-primary">復習する</button>
                    <button id="backToExams" class="btn-secondary">過去問一覧に戻る</button>
                </div>
            </div>
        `;
        
        // Add event listeners for result actions
        document.getElementById('reviewExam')?.addEventListener('click', () => {
            this.currentExam.currentQuestionIndex = 0;
            this.showCurrentQuestion();
        });
        
        document.getElementById('backToExams')?.addEventListener('click', () => {
            this.showSection('pastMaterials');
        });
        
        // Clear timer
        clearInterval(this.examTimer);
        this.examTimer = null;
    }
    
    formatTimeSpent() {
        if (!this.currentExam?.startTime || !this.currentExam?.endTime) return '--:--';
        
        const diff = Math.floor((this.currentExam.endTime - this.currentExam.startTime) / 1000);
        const minutes = Math.floor(diff / 60);
        const seconds = diff % 60;
        
        return `${minutes}分${seconds}秒`;
    }

    displayMaterials() {
        if (!this.materialsList) return;
        
        this.materialsList.innerHTML = this.materials
            .map(material => `
                <li class="material-item">
                    <a href="${material.url}" class="material-link">
                        <h3>${material.name}</h3>
                        <p>${material.description}</p>
                    </a>
                </li>
            `)
            .join('');
    }

    startQuiz() {
        this.quizStarted = true;
        this.currentQuestionIndex = 0;
        this.score = 0;
        this.showQuestion();
    }

    showQuestion() {
        if (this.currentQuestionIndex >= this.questions.length) {
            this.showResults();
            return;
        }
        
        const question = this.questions[this.currentQuestionIndex];
        const progress = ((this.currentQuestionIndex) / this.questions.length) * 100;
        
        // Support image-based questions if `image` property exists
        const questionContent = question.image ?
            `<div class="question-image-wrapper"><img src="${question.image}" alt="問題画像" class="question-image" /></div>` :
            `<p class="question-text">${question.question || ''}</p>`;

        this.quizContainer.innerHTML = `
            <div class="quiz-question">
                <div class="progress-container">
                    <div class="progress-bar" style="width: ${progress}%"></div>
                </div>
                <h3>問題 ${this.currentQuestionIndex + 1}/${this.questions.length}</h3>
                ${questionContent}
                <div class="quiz-options">
                    ${question.options.map((option, index) => `
                        <button class="option-btn" onclick="app.checkAnswer(${index})">
                            ${String.fromCharCode(65 + index)}. ${option}
                        </button>
                    `).join('')}
                </div>
            </div>
        `;
    }

    checkAnswer(selectedIndex) {
        const question = this.questions[this.currentQuestionIndex];
        const optionButtons = document.querySelectorAll('.option-btn');
        
        // Disable all buttons
        optionButtons.forEach(btn => {
            btn.disabled = true;
        });
        
        // Mark correct and incorrect answers
        if (selectedIndex === question.answer) {
            optionButtons[selectedIndex].classList.add('correct');
            this.score++;
        } else {
            optionButtons[selectedIndex].classList.add('incorrect');
            optionButtons[question.answer].classList.add('correct');
            optionButtons[selectedIndex].classList.add('shake');
        }
        
        // Show explanation
        const explanation = document.createElement('div');
        explanation.className = 'explanation mt-3 p-3 bg-light rounded';
        explanation.innerHTML = `
            <p><strong>解説:</strong> ${question.explanation}</p>
            <button class="btn btn-primary mt-2" onclick="app.nextQuestion()">次へ進む</button>
        `;
        
        document.querySelector('.quiz-question').appendChild(explanation);
    }

    nextQuestion() {
        this.currentQuestionIndex++;
        this.showQuestion();
    }

    showResults() {
        const scorePercentage = Math.round((this.score / this.questions.length) * 100);
        
        this.quizContainer.innerHTML = `
            <div class="quiz-results text-center">
                <h3>クイズ終了！</h3>
                <div class="score-display my-4">
                    <div class="score-circle mx-auto">
                        <span class="display-4">${scorePercentage}%</span>
                    </div>
                    <p class="mt-3">${this.score} / ${this.questions.length} 問正解</p>
                </div>
                <p class="mb-4">${this.getScoreFeedback(scorePercentage)}</p>
                <div class="d-flex justify-content-center gap-3">
                    <button class="btn btn-primary" onclick="app.startQuiz()">もう一度挑戦</button>
                    <button class="btn btn-outline-secondary" onclick="app.showSection('welcome')">ホームに戻る</button>
                </div>
            </div>
        `;
        
        this.quizStarted = false;
    }

    getScoreFeedback(percentage) {
        if (percentage >= 80) return 'ffd晴らしい！完璧なスコアです！';
        if (percentage >= 60) return '良い出来です！もう少しで完璧です！';
        if (percentage >= 40) return 'もう少し頑張りましょう！';
        return '基本から復習しましょう！';
    }

    resetQuiz() {
        this.quizStarted = false;
        this.currentQuestionIndex = 0;
        this.score = 0;
        
        if (this.quizContainer) {
            this.quizContainer.innerHTML = `
                <p>過去問からランダムに10問を抽出して模擬試験を行います。</p>
                <div class="d-flex gap-2">
                    <button id="startMockTestBtn" class="btn btn-primary">模擬試験を開始</button>
                </div>
            `;
            
            // Re-attach event listeners to the new buttons
            document.getElementById('startMockTestBtn').addEventListener('click', () => this.startMockTest());
        }
    }

    // Collect all questions from loaded past exams
    getAllPastQuestions() {
        const all = [];
        for (const year of Object.keys(this.pastExams)) {
            const seasons = this.pastExams[year];
            for (const season of Object.keys(seasons)) {
                seasons[season].forEach(exam => {
                    if (Array.isArray(exam.questions)) {
                        exam.questions.forEach(q => all.push(q));
                    }
                });
            }
        }
        return all;
    }

    // Fisher-Yates shuffle with enhanced randomization
    shuffleArray(arr) {
        const a = arr.slice();
        // Add timestamp to random seed for better randomness
        const seed = Date.now() % 1000000;
        for (let i = a.length - 1; i > 0; i--) {
            // Use both Math.random() and seed for better randomness
            const j = Math.floor((Math.random() + (seed / 1000000)) * (i + 1)) % (i + 1);
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }

    // Start a mock test by sampling up to 10 past-exam questions
    startMockTest() {
        const pool = this.getAllPastQuestions().filter(q => Array.isArray(q.options) && q.options.length >= 2);
        if (pool.length === 0) {
            alert('過去問が見つかりません。過去問データがロードされているか確認してください。');
            return;
        }
        
        // Clear any previous questions to ensure fresh randomization
        this.questions = [];
        
        const sampleSize = Math.min(10, pool.length);
        
        // Create a fresh shuffle with multiple rounds for better randomization
        let shuffled = this.shuffleArray(pool);
        // Shuffle again for extra randomness
        shuffled = this.shuffleArray(shuffled);
        
        const sampled = shuffled.slice(0, sampleSize).map(q => JSON.parse(JSON.stringify(q)));
        this.questions = sampled;
        
        console.log(`Mock test started with ${sampleSize} random questions from ${pool.length} total questions`);
        console.log('Sampled question IDs:', sampled.map((q, i) => `${i+1}. ${q.question?.substring(0, 30)}...`));
        
        this.startQuiz();
    }

    // Hook for the global mock CTA in Past Exams list
    startGlobalMogiMock() {
        this.startMockTest();
    }

}

// Initialize the app when the DOM is fully loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new StudyApp();
});
