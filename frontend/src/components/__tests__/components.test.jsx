import { render, screen, fireEvent } from '@testing-library/react'
import Button from '../Button'
import StatusBadge from '../StatusBadge'
import PriorityBadge from '../PriorityBadge'
import Pagination from '../Pagination'

describe('Button', () => {
  it('renders and handles clicks', () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Save</Button>)
    fireEvent.click(screen.getByText('Save'))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('can be disabled', () => {
    render(<Button disabled>Save</Button>)
    expect(screen.getByText('Save')).toBeDisabled()
  })
})

describe('StatusBadge', () => {
  it('shows a friendly label for the status value', () => {
    render(<StatusBadge status="in_progress" />)
    expect(screen.getByText('In Progress')).toBeInTheDocument()
  })
})

describe('PriorityBadge', () => {
  it('shows the priority label', () => {
    render(<PriorityBadge priority="urgent" />)
    expect(screen.getByText('Urgent')).toBeInTheDocument()
  })
})

describe('Pagination', () => {
  it('disables previous on the first page', () => {
    render(<Pagination page={1} pages={3} total={25} onChange={() => {}} />)
    expect(screen.getByText('Previous')).toBeDisabled()
    expect(screen.getByText('Next')).not.toBeDisabled()
  })

  it('calls onChange with the next page', () => {
    const onChange = vi.fn()
    render(<Pagination page={2} pages={3} total={25} onChange={onChange} />)
    fireEvent.click(screen.getByText('Next'))
    expect(onChange).toHaveBeenCalledWith(3)
  })

  it('renders nothing when there are no results', () => {
    const { container } = render(<Pagination page={1} pages={1} total={0} onChange={() => {}} />)
    expect(container).toBeEmptyDOMElement()
  })
})
