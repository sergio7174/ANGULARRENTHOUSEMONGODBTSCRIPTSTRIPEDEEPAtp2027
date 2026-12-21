import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TopmainmenuComponent } from './topmainmenu.component';

describe('TopmainmenuComponent', () => {
  let component: TopmainmenuComponent;
  let fixture: ComponentFixture<TopmainmenuComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TopmainmenuComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TopmainmenuComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
