/*
   Govt. Mono Tech Institute Mardan - Main JavaScript
   */

const API_BASE_URL = window.location.origin;

document.addEventListener("DOMContentLoaded", function () {
  document.addEventListener("click", function (event) {
    if (event.target.closest("[data-print-page]")) {
      window.print();
    }
  });

  /*
       HOMEPAGE HERO SLIDER
    */
  const heroSlider = document.querySelector(".hero-slider");
  if (heroSlider) {
    const slides = Array.from(heroSlider.querySelectorAll(".hero-slide"));
    const previousButton = heroSlider.querySelector(".hero-control.prev");
    const nextButton = heroSlider.querySelector(".hero-control.next");

    if (slides.length > 1 && previousButton && nextButton) {
      let currentSlide = slides.findIndex(function (slide) {
        return slide.classList.contains("is-active");
      });
      if (currentSlide < 0) currentSlide = 0;

      function showSlide(index) {
        slides[currentSlide].classList.remove("is-active");
        slides[currentSlide].setAttribute("aria-hidden", "true");
        slides[currentSlide].inert = true;
        currentSlide = (index + slides.length) % slides.length;
        slides[currentSlide].classList.add("is-active");
        slides[currentSlide].setAttribute("aria-hidden", "false");
        slides[currentSlide].inert = false;
      }

      let slideTimer = window.setInterval(function () {
        showSlide(currentSlide + 1);
      }, 5000);

      function restartSlideTimer() {
        window.clearInterval(slideTimer);
        slideTimer = window.setInterval(function () {
          showSlide(currentSlide + 1);
        }, 5000);
      }

      previousButton.addEventListener("click", function () {
        showSlide(currentSlide - 1);
        restartSlideTimer();
      });

      nextButton.addEventListener("click", function () {
        showSlide(currentSlide + 1);
        restartSlideTimer();
      });
    }
  }

  /*
       ABOUT PAGE IMAGE SLIDER
    */
  const aboutImageSlider = document.querySelector(".about-image-slider");
  if (aboutImageSlider) {
    const slides = Array.from(
      aboutImageSlider.querySelectorAll(".about-image-slide"),
    );

    if (slides.length > 1) {
      let currentSlide = slides.findIndex(function (slide) {
        return slide.classList.contains("is-active");
      });
      if (currentSlide < 0) currentSlide = 0;

      window.setInterval(function () {
        slides[currentSlide].classList.remove("is-active");
        slides[currentSlide].setAttribute("aria-hidden", "true");
        currentSlide = (currentSlide + 1) % slides.length;
        slides[currentSlide].classList.add("is-active");
        slides[currentSlide].setAttribute("aria-hidden", "false");
      }, 4000);
    }
  }

  /* 
       1. SELECT NAVBAR AND MENU
    */
  const navbar = document.querySelector(".main-navbar");
  const navbarMenu = document.querySelector("#mainMenu");

  /*
       2. CLOSE MOBILE MENU AFTER CLICK
    */
  const navLinks = document.querySelectorAll(".navbar-nav .nav-link");

  navLinks.forEach(function (link) {
    link.addEventListener("click", function (event) {
      // Do not close mobile menu when opening a dropdown
      if (this.classList.contains("dropdown-toggle")) {
        return;
      }

      // Check if the mobile menu is open
      if (navbarMenu && navbarMenu.classList.contains("show")) {
        const menu = bootstrap.Collapse.getOrCreateInstance(navbarMenu);
        menu.hide();
      }
    });
  });

  // Close mobile menu when a dropdown item is clicked
  const dropdownItems = document.querySelectorAll(".navbar-nav .dropdown-item");
  dropdownItems.forEach(function (item) {
    item.addEventListener("click", function () {
      if (navbarMenu && navbarMenu.classList.contains("show")) {
        const menu = bootstrap.Collapse.getOrCreateInstance(navbarMenu);
        menu.hide();
      }
    });
  });

  /* 
       3. NAVBAR SHADOW ON SCROLL
    */
  if (navbar) {
    window.addEventListener("scroll", function () {
      if (window.scrollY > 50) {
        navbar.style.boxShadow = "0 4px 15px rgba(0, 0, 0, 0.20)";
      } else {
        navbar.style.boxShadow = "none";
      }
    });
  }

  /*
       4. SMOOTH PAGE SCROLLING
    */
  const pageLinks = document.querySelectorAll('a[href^="#"]');

  pageLinks.forEach(function (link) {
    link.addEventListener("click", function (event) {
      const targetId = this.getAttribute("href");

      // Ignore empty or dropdown toggle hash links
      if (targetId === "#" || this.classList.contains("dropdown-toggle")) {
        return;
      }

      const targetSection = document.querySelector(targetId);

      if (targetSection) {
        event.preventDefault();
        targetSection.scrollIntoView({
          behavior: "smooth",
        });
      }
    });
  });

  /*
       5. ADMISSION FORMS FUNCTIONALITY
    */

  // 5.1 Passport Photograph Preview
  const photoInput = document.getElementById("passportPhoto");
  const photoPreview = document.getElementById("photoPreview");
  const photoPlaceholder = document.getElementById("photoPlaceholder");

  if (photoInput && photoPreview) {
    photoInput.addEventListener("change", function () {
      const file = this.files && this.files[0];
      if (file) {
        // Verify file type and size (limit to 5 MB)
        if (!file.type.match("image.*")) {
          alert("Please select a valid image file (JPG, PNG).");
          this.value = "";
          return;
        }
        if (file.size > 5 * 1024 * 1024) {
          alert("Photograph size should be 5 MB or less.");
          this.value = "";
          return;
        }

        const reader = new FileReader();
        reader.onload = function (e) {
          photoPreview.src = e.target.result;
          photoPreview.style.display = "block";
          if (photoPlaceholder) {
            photoPlaceholder.style.display = "none";
          }
        };
        reader.readAsDataURL(file);
      }
    });
  }

  // 5.2 Auto Date of Birth in Words Helper
  const dobFigure = document.getElementById("dobFigure");
  const dobWords = document.getElementById("dobWords");

  if (dobFigure && dobWords) {
    dobFigure.addEventListener("change", function () {
      const dateVal = this.value; // YYYY-MM-DD
      if (dateVal) {
        const words = convertDateToWords(dateVal);
        if (
          words &&
          (!dobWords.value || dobWords.getAttribute("data-auto") === "true")
        ) {
          dobWords.value = words;
          dobWords.setAttribute("data-auto", "true");
        }
      }
    });

    dobWords.addEventListener("input", function () {
      this.removeAttribute("data-auto");
    });
  }

  // 5.3 Academic Marks Calculation (Percentage & Division / Grade)
  const qualificationRows = document.querySelectorAll(".qualification-row");

  qualificationRows.forEach(function (row) {
    const obtainedInput = row.querySelector(".input-obtained");
    const totalInput = row.querySelector(".input-total");
    const percentInput = row.querySelector(".input-percentage");
    const gradeInput = row.querySelector(".input-grade");

    function calculateMarks() {
      if (!obtainedInput || !totalInput || !percentInput) return;

      const obtained = parseFloat(obtainedInput.value);
      const total = parseFloat(totalInput.value);

      if (!isNaN(obtained) && !isNaN(total) && total > 0) {
        if (obtained > total) {
          alert("Obtained marks cannot be greater than total marks.");
          obtainedInput.value = "";
          percentInput.value = "";
          if (gradeInput) gradeInput.value = "";
          return;
        }

        const percentage = ((obtained / total) * 100).toFixed(2);
        percentInput.value = percentage + "%";

        if (gradeInput) {
          let grade = "";
          if (percentage >= 80) grade = "A-1 (Outstanding)";
          else if (percentage >= 70) grade = "A (Excellent)";
          else if (percentage >= 60) grade = "B (Very Good)";
          else if (percentage >= 50) grade = "C (Good)";
          else if (percentage >= 40) grade = "D (Fair)";
          else grade = "E (Pass)";
          gradeInput.value = grade;
        }
      } else {
        percentInput.value = "";
        if (gradeInput) gradeInput.value = "";
      }
    }

    if (obtainedInput && totalInput) {
      obtainedInput.addEventListener("input", calculateMarks);
      totalInput.addEventListener("input", calculateMarks);
    }
  });

  // 5.4 Admission Form Submission Handler (DIT & DAE → POST /submit-admission)
  const onlineAdmissionForm = document.getElementById("onlineAdmissionForm");
  const submissionFeedback = document.getElementById("submissionFeedback");

  if (onlineAdmissionForm) {
    let printPlaceholders = [];
    let printDefaultValues = [];
    const editedDefaultFields = new WeakSet();
    const defaultPersonalFields = onlineAdmissionForm.querySelectorAll(
      "#nationality, #religion",
    );
    const academicFields = onlineAdmissionForm.querySelectorAll(
      ".academic-table input",
    );

    defaultPersonalFields.forEach(function (field) {
      field.addEventListener("input", function () {
        editedDefaultFields.add(field);
      });
    });

    academicFields.forEach(function (field) {
      field.addEventListener("input", function () {
        editedDefaultFields.add(field);
      });
    });

    window.addEventListener("beforeprint", function () {
      printPlaceholders = [];
      printDefaultValues = [];
      onlineAdmissionForm
        .querySelectorAll("input[placeholder], textarea[placeholder]")
        .forEach(function (field) {
          if (!field.value.trim()) {
            printPlaceholders.push({
              field: field,
              placeholder: field.getAttribute("placeholder"),
            });
            field.removeAttribute("placeholder");
          }
        });

      defaultPersonalFields.forEach(function (field) {
        if (
          !editedDefaultFields.has(field) &&
          field.value === field.defaultValue
        ) {
          printDefaultValues.push({
            field: field,
            value: field.value,
          });
          field.value = "";
        }
      });

      academicFields.forEach(function (field) {
        if (
          !editedDefaultFields.has(field) &&
          field.value === field.defaultValue &&
          field.value
        ) {
          printDefaultValues.push({
            field: field,
            value: field.value,
          });
          field.value = "";
        }
      });
    });

    window.addEventListener("afterprint", function () {
      printPlaceholders.forEach(function (entry) {
        if (!entry.field.value.trim()) {
          entry.field.setAttribute("placeholder", entry.placeholder);
        }
      });
      printPlaceholders = [];

      printDefaultValues.forEach(function (entry) {
        if (!entry.field.value) {
          entry.field.value = entry.value;
        }
      });
      printDefaultValues = [];
    });

    onlineAdmissionForm.addEventListener("submit", async function (e) {
      e.preventDefault();

      // Run standard HTML5 validation
      if (!this.checkValidity()) {
        this.reportValidity();
        return;
      }

      // Photo check
      if (
        photoInput &&
        photoInput.required &&
        (!photoInput.files || photoInput.files.length === 0)
      ) {
        alert("Please attach your 1x1 passport size attested photograph.");
        photoInput.focus();
        return;
      }

      // Disable submit button to prevent double-click
      const submitBtn = this.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML =
          '<i class="fas fa-spinner fa-spin me-2"></i> Submitting... Please wait (server may take 30-50s to wake up)';
      }
      if (submissionFeedback) {
        submissionFeedback.style.display = "block";
        submissionFeedback.className = "alert alert-info shadow-sm mt-4 p-4";
        submissionFeedback.textContent =
          "Submitting... Please wait (server may take 30-50s to wake up).";
      }

      const formData = new FormData(this);

      try {
        const response = await fetch(`${API_BASE_URL}/submit-admission`, {
          method: "POST",
          body: formData,
        });

        const data = await response.json();

        if (response.ok && data.success) {
          if (submissionFeedback) {
            submissionFeedback.style.display = "block";
            submissionFeedback.className =
              "alert alert-success shadow-sm mt-4 p-4";
            submissionFeedback.innerHTML = `
                            <div class="d-flex align-items-start">
                                <i class="fas fa-check-circle fa-2x me-3 text-success"></i>
                                <div>
                                    <h5 class="alert-heading fw-bold mb-2">Application Submitted Successfully!</h5>
                                    <p class="mb-2">Your admission application (Application Ref: <strong>${data.applicationNumber || "GM-2026-OK"}</strong>) has been emailed to the institute.</p>
                                    <p class="mb-2">Please print a copy of your completed application form for your records and admission verification.</p>
                                    <button type="button" class="btn btn-outline-success btn-sm mt-2" data-print-page>
                                        <i class="fas fa-print me-1"></i> Print / Save Application Copy
                                    </button>
                                </div>
                            </div>
                        `;
            submissionFeedback.scrollIntoView({
              behavior: "smooth",
              block: "center",
            });
          }
        } else {
          throw new Error(data.message || "Server error");
        }
      } catch (err) {
        const errorMessage =
          err.message ||
          "Could not connect to the server. Please ensure the server is running and try again.";
        if (submissionFeedback) {
          submissionFeedback.style.display = "block";
          submissionFeedback.className =
            "alert alert-danger shadow-sm mt-4 p-4";
          submissionFeedback.innerHTML = `
                        <div class="d-flex align-items-start">
                            <i class="fas fa-exclamation-triangle fa-2x me-3 text-danger"></i>
                            <div>
                                <h5 class="alert-heading fw-bold mb-2">Submission Failed</h5>
                                <p class="mb-2">${errorMessage}</p>
                                <p class="mb-0"><strong>Tip:</strong> You can also print this form and submit it in person at the Govt. Mono Tech Institute Mardan Admission Office.</p>
                            </div>
                        </div>
                    `;
          submissionFeedback.scrollIntoView({
            behavior: "smooth",
            block: "center",
          });
        } else {
          alert(errorMessage);
        }
      } finally {
        // Re-enable submit button
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML =
            '<i class="fas fa-paper-plane me-2"></i> Submit Application';
        }
      }
    });
  }

  // 5.5 Admission Enquiry Form Submission Handler (admissions.html → POST /submit-enquiry)
  const admissionEnquiryForm = document.getElementById("admissionForm");
  const formMessage = document.getElementById("formMessage");

  if (admissionEnquiryForm) {
    admissionEnquiryForm.addEventListener("submit", async function (e) {
      e.preventDefault();

      if (!this.checkValidity()) {
        this.reportValidity();
        return;
      }

      const submitBtn = this.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML =
          '<i class="fas fa-spinner fa-spin me-2"></i> Sending...';
      }

      const formData = new FormData(this);
      const bodyData = {};
      formData.forEach(function (value, key) {
        bodyData[key] = value;
      });

      try {
        const response = await fetch(`${API_BASE_URL}/submit-enquiry`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(bodyData),
        });

        const data = await response.json();

        if (response.ok && data.success) {
          if (formMessage) {
            formMessage.innerHTML = `
                            <div class="alert alert-success shadow-sm p-4">
                                <div class="d-flex align-items-start">
                                    <i class="fas fa-check-circle fa-2x me-3 text-success"></i>
                                    <div>
                                        <h5 class="alert-heading fw-bold mb-2">Enquiry Submitted Successfully!</h5>
                                        <p class="mb-0">${data.message}</p>
                                    </div>
                                </div>
                            </div>
                        `;
          }
          admissionEnquiryForm.reset();
        } else {
          throw new Error(data.message || "Server error");
        }
      } catch (err) {
        const errorMessage =
          err.message ||
          "Could not connect to the server. Please try again later or contact the institute directly.";
        if (formMessage) {
          formMessage.innerHTML = `
                        <div class="alert alert-danger shadow-sm p-4">
                            <div class="d-flex align-items-start">
                                <i class="fas fa-exclamation-triangle fa-2x me-3 text-danger"></i>
                                <div>
                                    <h5 class="alert-heading fw-bold mb-2">Submission Failed</h5>
                                    <p class="mb-0">${errorMessage}</p>
                                </div>
                            </div>
                        </div>
                    `;
        } else {
          alert(errorMessage);
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML =
            'Submit Enquiry <i class="fas fa-arrow-right ms-2"></i>';
        }
      }
    });
  }

  /*
       6. DATE CONVERSION HELPER
    */
  function convertDateToWords(dateStr) {
    if (!dateStr) return "";
    const parts = dateStr.split("-");
    if (parts.length !== 3) return "";

    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);

    const months = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];

    const days = [
      "",
      "First",
      "Second",
      "Third",
      "Fourth",
      "Fifth",
      "Sixth",
      "Seventh",
      "Eighth",
      "Ninth",
      "Tenth",
      "Eleventh",
      "Twelfth",
      "Thirteenth",
      "Fourteenth",
      "Fifteenth",
      "Sixteenth",
      "Seventeenth",
      "Eighteenth",
      "Nineteenth",
      "Twentieth",
      "Twenty-First",
      "Twenty-Second",
      "Twenty-Third",
      "Twenty-Fourth",
      "Twenty-Fifth",
      "Twenty-Sixth",
      "Twenty-Seventh",
      "Twenty-Eighth",
      "Twenty-Ninth",
      "Thirtieth",
      "Thirty-First",
    ];

    function numberToWords(num) {
      const ones = [
        "",
        "One",
        "Two",
        "Three",
        "Four",
        "Five",
        "Six",
        "Seven",
        "Eight",
        "Nine",
        "Ten",
        "Eleven",
        "Twelve",
        "Thirteen",
        "Fourteen",
        "Fifteen",
        "Sixteen",
        "Seventeen",
        "Eighteen",
        "Nineteen",
      ];
      const tens = [
        "",
        "",
        "Twenty",
        "Thirty",
        "Forty",
        "Fifty",
        "Sixty",
        "Seventy",
        "Eighty",
        "Ninety",
      ];

      if (num < 20) return ones[num];
      if (num < 100)
        return (
          tens[Math.floor(num / 10)] +
          (num % 10 !== 0 ? " " + ones[num % 10] : "")
        );
      if (num < 1000)
        return (
          ones[Math.floor(num / 100)] +
          " Hundred" +
          (num % 100 !== 0 ? " and " + numberToWords(num % 100) : "")
        );
      if (num < 10000)
        return (
          numberToWords(Math.floor(num / 1000)) +
          " Thousand" +
          (num % 1000 !== 0 ? " " + numberToWords(num % 1000) : "")
        );
      return num.toString();
    }

    const dayWord = days[day] || day.toString();
    const monthWord = months[month] || "";
    const yearWord = numberToWords(year);

    return `${dayWord} ${monthWord} ${yearWord}`;
  }
});
